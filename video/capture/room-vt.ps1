# Records the "Walk the moves" 3D room frame by frame under DevTools virtual time, so the capture runs
# at an exact 30 fps no matter how slow the headless renderer is. Needs the dev server
# (docker compose up -d app). Based on %TEMP%\igor-shots\play-check.ps1 (headless Edge + DevTools).
# Output: video/capture/room-frames/f00000.png ... (2x, cropped to the room, its controls and the move text).
# Usage: powershell -File room-vt.ps1 [-Frames 600] [-Lead 15]
param([int]$Frames = 600, [int]$Lead = 15, [double]$Scale = 2)
$ErrorActionPreference = "Continue"
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$out = Join-Path $PSScriptRoot "room-frames"
Remove-Item $out -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory $out | Out-Null
$a = "--headless=new --enable-gpu --use-angle=d3d11 --hide-scrollbars --window-size=1600,1000 --remote-debugging-port=9333 --user-data-dir=`"$env:TEMP\igor-edge`" `"http://localhost:5173/?demo&tab=map`""
$p = Start-Process -FilePath $edge -ArgumentList $a -PassThru
Start-Sleep 12
$tabs = Invoke-RestMethod http://127.0.0.1:9333/json
$ws = ($tabs | Where-Object { $_.type -eq "page" } | Select-Object -First 1).webSocketDebuggerUrl
$c = New-Object System.Net.WebSockets.ClientWebSocket
$c.ConnectAsync([Uri]$ws, [Threading.CancellationToken]::None).Wait()
$script:id = 0
$script:expired = $false
function Raw($method, $params) {
  $script:id++
  $msg = @{ id = $script:id; method = $method; params = $params } | ConvertTo-Json -Depth 6 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($msg)
  $c.SendAsync([ArraySegment[byte]]$bytes, "Text", $true, [Threading.CancellationToken]::None).Wait()
  return $script:id
}
function Recv() {
  $sb = New-Object Text.StringBuilder
  while ($true) {
    $buf = New-Object byte[] 8388608
    $r = $c.ReceiveAsync([ArraySegment[byte]]$buf, [Threading.CancellationToken]::None).Result
    [void]$sb.Append([Text.Encoding]::UTF8.GetString($buf, 0, $r.Count))
    if ($r.EndOfMessage) { return ($sb.ToString() | ConvertFrom-Json) }
  }
}
function Send($method, $params) {
  $want = Raw $method $params
  while ($true) {
    $o = Recv
    if ($o.method -eq "Emulation.virtualTimeBudgetExpired") { $script:expired = $true }
    if ($o.id -eq $want) { return $o }
  }
}
function Eval($js) { (Send "Runtime.evaluate" @{ expression = $js; returnByValue = $true }).result.result.value }
function Advance($ms) {
  $script:expired = $false
  Send "Emulation.setVirtualTimePolicy" @{ policy = "advance"; budget = $ms } | Out-Null
  while (-not $script:expired) { $o = Recv; if ($o.method -eq "Emulation.virtualTimeBudgetExpired") { $script:expired = $true } }
}
for ($i = 0; $i -lt 60; $i++) { if ((Eval "!!document.querySelector('.room3d-label')") -eq $true) { break }; Start-Sleep 1 }; "waited $i s"
Start-Sleep 3
# Crop: from the replay controls down to the move text under the room.
$rect = Eval "(() => { const b = document.querySelector('[aria-label=Play]').getBoundingClientRect(); const s = document.querySelector('.replay-status').getBoundingClientRect(); const cv = document.querySelector('canvas').getBoundingClientRect(); return JSON.stringify({x: cv.x - 2, y: b.y - 12, w: cv.width + 4, h: s.bottom + 12 - (b.y - 12)}); })()"
"clip: $rect"
$clip = $rect | ConvertFrom-Json
Send "Emulation.setVirtualTimePolicy" @{ policy = "pause" } | Out-Null
$step = 1000.0 / 30
for ($k = 0; $k -lt $Frames; $k++) {
  if ($k -eq $Lead) { Eval "document.querySelector('[aria-label=""Play""]').click(); 'clicked'" | Out-Null }
  Advance $step
  $shot = Send "Page.captureScreenshot" @{ format = "png"; captureBeyondViewport = $false; clip = @{ x = $clip.x; y = $clip.y; width = $clip.w; height = $clip.h; scale = $Scale } }
  [IO.File]::WriteAllBytes((Join-Path $out ("f{0:D5}.png" -f $k)), [Convert]::FromBase64String($shot.result.data))
  if ($k % 60 -eq 0) { "frame $k " + (Eval "document.querySelector('.replay-status')?.textContent") }
}
"end: " + (Eval "document.querySelector('.replay-status')?.textContent")
$c.Dispose()
Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
Get-Process msedge -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like "*igor-edge*" } | Stop-Process -Force -ErrorAction SilentlyContinue
