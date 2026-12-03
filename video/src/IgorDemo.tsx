import React from "react";
import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  Series,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadSans } from "@remotion/google-fonts/IBMPlexSans";
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";

// Same typefaces as the app (app/index.html). All three are SIL Open Font License.
const serif = loadSerif("normal", { weights: ["500", "800"], subsets: ["latin"] }).fontFamily;
const sans = loadSans("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily;
const mono = loadMono("normal", { weights: ["400", "600"], subsets: ["latin"] }).fontFamily;

export const FPS = 30;

// Colours from app/src/styles.css; muted is lifted a little for video legibility.
const C = {
  bg: "#070a08",
  panel: "#101812",
  line: "#2a3a2f",
  ink: "#e6efe7",
  muted: "#a9bcae",
  acid: "#b6ff3b",
  danger: "#ff3b5c",
  warn: "#ffcf3b",
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- building blocks ---------- */

const Backdrop: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(1200px 700px at 15% 0%, rgba(182,255,59,0.10), transparent 60%), radial-gradient(900px 600px at 100% 100%, rgba(255,59,92,0.06), transparent 60%), ${C.bg}`,
    }}
  />
);

const Scene: React.FC<{ dur: number; chapter?: number; children: React.ReactNode }> = ({ dur, chapter, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 12, dur - 12, dur], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>
      {chapter !== undefined && <Chapters active={chapter} />}
    </AbsoluteFill>
  );
};

const CHAPTERS = ["Problem", "Today", "Plan", "Compiler", "Safety", "Print", "Kiro"];
const Chapters: React.FC<{ active: number }> = ({ active }) => (
  <div style={{ position: "absolute", left: 100, right: 100, bottom: 34, display: "flex", gap: 10 }}>
    {CHAPTERS.map((c, i) => (
      <div key={c} style={{ flex: 1 }}>
        <div style={{ height: 4, borderRadius: 2, background: i <= active ? C.acid : C.line, opacity: i === active ? 1 : 0.55 }} />
        <div style={{ fontFamily: mono, fontSize: 18, marginTop: 8, color: i === active ? C.acid : C.muted, letterSpacing: 1.5, textTransform: "uppercase" }}>
          {c}
        </div>
      </div>
    ))}
  </div>
);

const Reveal: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f - at, fps, config: { damping: 200 } });
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * 18}px)`, ...style }}>{children}</div>;
};

const Eyebrow: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = C.acid }) => (
  <div style={{ fontFamily: mono, fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color, marginBottom: 18 }}>{children}</div>
);

const Title: React.FC<{ children: React.ReactNode; size?: number }> = ({ children, size = 66 }) => (
  <div style={{ fontFamily: serif, fontWeight: 800, fontSize: size, lineHeight: 1.05, color: C.ink, marginBottom: 34 }}>{children}</div>
);

const Line: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => (
  <Reveal at={at} style={{ fontFamily: sans, fontSize: 33, lineHeight: 1.38, color: C.ink, marginBottom: 24 }}>
    {children}
  </Reveal>
);

const Side: React.FC<{ eyebrow: string; title: React.ReactNode; width?: number; children: React.ReactNode }> = ({ eyebrow, title, width = 640, children }) => (
  <div style={{ position: "absolute", left: 100, top: 110, width }}>
    <Eyebrow>{eyebrow}</Eyebrow>
    <Title>{title}</Title>
    {children}
  </div>
);

const Src: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontFamily: mono, fontSize: 21, color: C.muted, marginTop: 10, wordBreak: "break-all" }}>{children}</div>
);

type HL = { x: number; y: number; w: number; h: number; at: number; until?: number; color?: string };

// A real screenshot of the app. Coordinates (iw, ih, highlights, pan) are in CSS pixels of the capture;
// the PNGs are captured at 2x, so they stay sharp when scaled up.
const Shot: React.FC<{
  src: string;
  iw: number;
  ih: number;
  x: number;
  y: number;
  w: number;
  h: number;
  pan?: { frames: [number, number]; ys: [number, number] }[];
  hl?: HL[];
  opacity?: number;
  light?: boolean;
  scale?: number;
  ox?: number;
}> = ({ src, iw, ih, x, y, w, h, pan = [], hl = [], opacity = 1, light, scale, ox = 0 }) => {
  const f = useCurrentFrame();
  const s = scale ?? w / iw;
  const boxH = Math.min(h, ih * s);
  let py = pan.length ? pan[0].ys[0] : 0;
  for (const p of pan) {
    if (f >= p.frames[0]) py = interpolate(f, p.frames, p.ys, { ...clamp, easing: Easing.inOut(Easing.cubic) });
  }
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: boxH,
        overflow: "hidden",
        borderRadius: 16,
        border: `2px solid ${C.line}`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(182,255,59,0.08)",
        background: light ? "#fff" : C.bg,
        opacity,
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, width: iw * s, height: ih * s, transform: `translate(${-ox * s}px, ${-py * s}px)` }}>
        <Img src={staticFile(src)} style={{ width: iw * s, height: ih * s, display: "block" }} />
        {hl.map((r, i) => (
          <Highlight key={i} r={r} s={s} />
        ))}
      </div>
    </div>
  );
};

const Highlight: React.FC<{ r: HL; s: number }> = ({ r, s }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f - r.at, fps, config: { damping: 18, stiffness: 120 } });
  const out = r.until !== undefined ? interpolate(f, [r.until, r.until + 10], [1, 0], clamp) : 1;
  const color = r.color ?? C.acid;
  const pad = 6;
  return (
    <div
      style={{
        position: "absolute",
        left: r.x * s - pad,
        top: r.y * s - pad,
        width: r.w * s + pad * 2,
        height: r.h * s + pad * 2,
        border: `4px solid ${color}`,
        borderRadius: 12,
        boxShadow: `0 0 28px ${color}, inset 0 0 18px ${color}55`,
        opacity: Math.min(1, p) * out,
        transform: `scale(${interpolate(p, [0, 1], [1.08, 1])})`,
      }}
    />
  );
};

// Marks the moment a button was clicked during capture.
const Click: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < -20 || t > 40) return null;
  const arrive = interpolate(t, [-20, 0], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ring = interpolate(t, [0, 24], [16, 90], clamp);
  const ringO = interpolate(t, [0, 24], [1, 0], clamp);
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: x - ring / 2,
          top: y - ring / 2,
          width: ring,
          height: ring,
          borderRadius: "50%",
          border: `4px solid ${C.acid}`,
          opacity: t >= 0 ? ringO : 0,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 14,
          top: y - 14,
          width: 28,
          height: 28,
          borderRadius: "50%",
          background: C.acid,
          boxShadow: `0 0 24px ${C.acid}`,
          opacity: arrive * interpolate(t, [24, 40], [1, 0], clamp),
          transform: `scale(${t >= 0 && t < 6 ? 0.8 : 1})`,
        }}
      />
    </>
  );
};

const Diamond: React.FC<{ size: number; color?: string; label?: string }> = ({ size, color = C.acid, label }) => (
  <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
    <div
      style={{
        position: "absolute",
        width: size * 0.7,
        height: size * 0.7,
        border: `${Math.max(3, size / 14)}px solid ${color}`,
        transform: "rotate(45deg)",
        boxShadow: `0 0 ${size / 3}px ${color}88`,
        borderRadius: size / 20,
      }}
    />
    {label && <span style={{ fontFamily: mono, fontWeight: 600, fontSize: size / 4, color }}>{label}</span>}
  </div>
);

/* ---------- scenes ---------- */

const D = {
  title: 150,
  user: 330,
  alpha: 240,
  app: 230,
  today: 330,
  plan: 540,
  tryit: 380,
  walk: 420,
  graph: 420,
  trace: 250,
  unknown: 345,
  tests: 280,
  print: 150,
  why: 180,
  close: 255,
};
export const TOTAL_FRAMES = Object.values(D).reduce((a, b) => a + b, 0);

// Narration: one WAV per scene in public/audio/narration/. Each clip starts NARRATION_START frames
// into its scene, after the 0.4 s fade-in. NARRATION_FRAMES is each WAV's length at 30 fps,
// rounded up (scene-01.wav 3.58 s = 108 frames, and so on in order). Scenes 4, 6, 7, 8 and 12 were
// regenerated with Piper (voices/regen.py) after the copy changed; scene 8 is Walk the moves.
const NARRATION_START = 12;
const NARRATION_FRAMES = [108, 307, 217, 168, 298, 499, 341, 314, 385, 221, 317, 252, 105, 159, 216];

const sceneStarts: number[] = [];
Object.values(D).reduce((t, len) => {
  sceneStarts.push(t);
  return t + len;
}, 0);

const NARRATION_WINDOWS = NARRATION_FRAMES.map((len, i) => ({
  from: sceneStarts[i] + NARRATION_START,
  to: sceneStarts[i] + NARRATION_START + len,
}));

const SceneNarration: React.FC<{ n: number }> = ({ n }) => (
  <Sequence from={NARRATION_START}>
    <Audio src={staticFile(`audio/narration/scene-${String(n).padStart(2, "0")}.wav`)} volume={0.85} />
  </Sequence>
);

// Background music sits at 0.25 between narration clips and 0.12 under them, with 15-frame
// crossfades, and fades out over the last 2 seconds. The track is 3:56 long, so it plays once.
// Narration runs at 0.85 so the summed mix stays under 0 dBFS.
const MUSIC_FADE = 15;
const MusicBed: React.FC = () => {
  const frame = useCurrentFrame();
  const speaking = Math.max(
    0,
    ...NARRATION_WINDOWS.map((w) =>
      interpolate(frame, [w.from - MUSIC_FADE, w.from, w.to - 1, w.to - 1 + MUSIC_FADE], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    ),
  );
  const bed = interpolate(speaking, [0, 1], [0.25, 0.12]);
  const outro = interpolate(frame, [TOTAL_FRAMES - 60, TOTAL_FRAMES], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <Audio src={staticFile("audio/music.mp3")} volume={bed * outro} />;
};

const TitleScene: React.FC = () => {
  const f = useCurrentFrame();
  const glow = interpolate(f, [0, 40], [0, 1], clamp);
  return (
    <Scene dur={D.title}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <div style={{ opacity: glow }}>
          <Diamond size={150} />
        </div>
        <Reveal at={10}>
          <div style={{ fontFamily: serif, fontWeight: 800, fontSize: 170, color: C.ink, letterSpacing: 8, marginTop: 20 }}>IGOR</div>
        </Reveal>
        <Reveal at={25}>
          <div style={{ fontFamily: mono, fontSize: 34, color: C.acid, letterSpacing: 10, textTransform: "uppercase" }}>the stockroom lab assistant</div>
        </Reveal>
        <Reveal at={50}>
          <div style={{ fontFamily: sans, fontSize: 28, color: C.muted, marginTop: 50 }}>Kiroween 2026 · Frankenstein category</div>
        </Reveal>
      </AbsoluteFill>
    </Scene>
  );
};

const UserScene: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [130, 175], [0, 48], { ...clamp, easing: Easing.out(Easing.cubic) }));
  return (
    <Scene dur={D.user} chapter={0}>
      <Side eyebrow="The user" title="A teacher who inherited a chemical stockroom">
        <Line at={20}>School science teachers and lab technicians run these rooms. Most have no safety officer on site.</Line>
        <Line at={70}>
          Their question is simple: <b style={{ color: C.acid }}>“Where does each bottle go?”</b>
        </Line>
      </Side>
      <Reveal at={120} style={{ position: "absolute", left: 860, top: 210, width: 960 }}>
        <div style={{ border: `2px solid ${C.danger}88`, borderRadius: 20, padding: "50px 56px", background: "rgba(255,59,92,0.07)" }}>
          <div style={{ fontFamily: serif, fontWeight: 800, fontSize: 220, color: C.danger, lineHeight: 1 }}>{n}%</div>
          <div style={{ fontFamily: sans, fontSize: 40, color: C.ink, lineHeight: 1.3, marginTop: 20 }}>
            of schools inspected by New Jersey DEP were storing incompatible chemicals together.
          </div>
          <Src>Source: NJ DEP School Chemical Management Program</Src>
          <Src>https://www.nj.gov/dep/enforcement/schoolchem.html</Src>
        </div>
      </Reveal>
    </Scene>
  );
};

// The first shelf of the demo stockroom (app/src/lib/demo.ts), and the first five problems the Today tab lists for it.
const SHELF_A = ["Acetic acid", "Acetone", "Activated charcoal", "Ammonium hydroxide", "Ammonium nitrate", "Barium chloride", "Benzoic acid", "Calcium carbonate"];
const PAIRS = [1, 2, 3, 4, 5];

const AlphaScene: React.FC = () => {
  const f = useCurrentFrame();
  const left = 110;
  const step = 212;
  const top = 560;
  return (
    <Scene dur={D.alpha} chapter={0}>
      <div style={{ position: "absolute", left: 100, top: 110, width: 1700 }}>
        <Eyebrow>The problem</Eyebrow>
        <Title>Alphabetical shelving puts incompatible chemicals side by side</Title>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {PAIRS.map((j, k) => {
          const x0 = left + step / 2 - 6;
          const x1 = left + j * step + step / 2 - 6;
          const hgt = 50 + j * 34;
          const d = `M ${x0} ${top} C ${x0} ${top - hgt}, ${x1} ${top - hgt}, ${x1} ${top}`;
          const p = interpolate(f, [60 + k * 14, 85 + k * 14], [0, 1], clamp);
          return <path key={j} d={d} fill="none" stroke={C.danger} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />;
        })}
      </svg>
      {SHELF_A.map((name, i) => (
        <Reveal key={name} at={15 + i * 4} style={{ position: "absolute", left: left + i * step, top, width: step - 12 }}>
          <div
            style={{
              height: 150,
              borderRadius: "14px 14px 6px 6px",
              border: `2px solid ${i === 0 || PAIRS.includes(i) ? C.danger + "aa" : C.line}`,
              background: C.panel,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: 10,
              fontFamily: sans,
              fontWeight: 600,
              fontSize: 25,
              color: C.ink,
            }}
          >
            {name}
          </div>
        </Reveal>
      ))}
      <div style={{ position: "absolute", left, top: top + 160, width: step * 8 - 12, height: 10, background: "#3a463d", borderRadius: 4 }} />
      <Reveal at={150} style={{ position: "absolute", left: 100, top: 780, width: 1720 }}>
        <div style={{ fontFamily: sans, fontSize: 33, color: C.ink, lineHeight: 1.4 }}>
          Shelf A of the demo stockroom: acetic acid sits next to a solvent, a flammable solid, a base, an oxidizer and a toxic salt. IGOR finds <b style={{ color: C.danger }}>20 problems</b> on this shelf alone.
        </div>
        <Src>Source: University of Maryland EHS, umaryland.edu/ehs (chemical segregation and storage)</Src>
      </Reveal>
    </Scene>
  );
};

const AppScene: React.FC = () => (
  <Scene dur={D.app} chapter={0}>
    <div style={{ position: "absolute", left: 100, top: 60, width: 1720 }}>
      <Eyebrow>The app, running on the demo stockroom</Eyebrow>
    </div>
    <Shot
      src="shots/01-home.png"
      iw={1920}
      ih={1080}
      x={100}
      y={120}
      w={1300}
      h={732}
      hl={[
        { x: 328, y: 162, w: 440, h: 625, at: 40, until: 120 },
        { x: 328, y: 808, w: 440, h: 272, at: 120, until: 190 },
        { x: 792, y: 163, w: 800, h: 42, at: 190 },
      ]}
    />
    <div style={{ position: "absolute", left: 1450, top: 140, width: 400 }}>
      <Line at={40}>
        <b style={{ color: C.acid }}>1</b> Paste the inventory: 45 bottles, shelved alphabetically on Shelves A to E.
      </Line>
      <Line at={120}>
        <b style={{ color: C.acid }}>2</b> List the storage you own: 1 flammables cabinet, 2 corrosives cabinets, 5 shelves.
      </Line>
      <Line at={190}>IGOR answers in five tabs.</Line>
    </div>
  </Scene>
);

const TodayScene: React.FC = () => (
  <Scene dur={D.today} chapter={1}>
    <Side eyebrow="Tab 1 · Today" title={<>78 dangerous pairs</>}>
      <Line at={20}>IGOR audits the shelves as they stand today.</Line>
      <Line at={60}>78 incompatible pairs share a shelf, plus 7 chemicals in the wrong kind of storage.</Line>
      <Line at={150}>Each pair says why, for example “Acid meets base: violent heat and spattering.”</Line>
    </Side>
    <Shot
      src="shots/02-today.png"
      iw={800}
      ih={1660}
      x={840}
      y={90}
      w={980}
      h={880}
      pan={[{ frames: [230, 320], ys: [0, 520] }]}
      hl={[
        { x: 0, y: 63, w: 800, h: 90, at: 60, color: C.danger, until: 140 },
        { x: 16, y: 292, w: 768, h: 36, at: 150 },
      ]}
    />
  </Scene>
);

const PlanScene: React.FC = () => (
  <Scene dur={D.plan} chapter={2}>
    <Side eyebrow="Tab 2 · IGOR's plan" title="Where each bottle goes">
      <Line at={20}>39 of 45 bottles placed by IGOR's rules, in 33 moves.</Line>
      <Line at={110}>6 bottles could not be placed. Each one gets a reason.</Line>
      <Line at={220}>
        The shopping list: <b style={{ color: C.acid }}>add 2 corrosives cabinets and 2 open shelves.</b>
      </Line>
      <Line at={380}>Each cabinet lists what goes in it and which shelf it comes from.</Line>
    </Side>
    <Shot
      src="shots/03-plan.png"
      iw={800}
      ih={1380}
      x={840}
      y={90}
      w={980}
      h={880}
      pan={[{ frames: [360, 450], ys: [0, 440] }]}
      hl={[
        { x: 0, y: 80, w: 480, h: 34, at: 20, until: 100 },
        { x: 0, y: 128, w: 800, h: 312, at: 110, until: 210, color: C.danger },
        { x: 18, y: 170, w: 764, h: 44, at: 220, until: 350 },
        { x: 0, y: 455, w: 258, h: 376, at: 470 },
      ]}
    />
  </Scene>
);

const TryScene: React.FC = () => {
  const f = useCurrentFrame();
  const swap = interpolate(f, [96, 112], [0, 1], clamp);
  const s = 980 / 800;
  const pan = [{ frames: [270, 340] as [number, number], ys: [0, 644] as [number, number] }];
  return (
    <Scene dur={D.tryit} chapter={2}>
      <Side eyebrow="Tab 2 · Try it" title="Buy it, then plan again">
        <Line at={20}>“Try it” adds the four suggested units to your storage list. IGOR plans again.</Line>
        <Line at={130}>Now 43 of 45 bottles are placed.</Line>
        <Line at={190}>Two still need a person: picric acid (do not move it, call hazmat) and zinc chloride (no group yet).</Line>
        <Line at={290}>The new units hold the nitric acid, the inorganic bases and two oxidizers.</Line>
      </Side>
      <Shot src="shots/03-plan.png" iw={800} ih={1380} x={840} y={90} w={980} h={880} opacity={1 - swap} hl={[{ x: 716, y: 176, w: 62, h: 30, at: 40 }]} />
      <Shot
        src="shots/04-plan-after.png"
        iw={800}
        ih={1362}
        x={840}
        y={90}
        w={980}
        h={880}
        opacity={swap}
        pan={pan}
        hl={[
          { x: 0, y: 80, w: 480, h: 34, at: 130, until: 260 },
          { x: 0, y: 128, w: 800, h: 103, at: 190, until: 260, color: C.danger },
          { x: 541, y: 998, w: 259, h: 204, at: 300 },
          { x: 0, y: 1213, w: 800, h: 149, at: 300 },
        ]}
      />
      <div style={{ position: "absolute", left: 840, top: 90 }}>
        <Click x={747 * s} y={191 * s} at={90} />
      </div>
    </Scene>
  );
};

// Tab 5. Real footage of the app's 3D room (app/src/components/Room3D.tsx), recorded from the dev server
// frame by frame under DevTools virtual time by capture/room-vt.ps1, so 1 capture frame = 1 video frame.
// Play is clicked at capture frame 15; one move takes 2.5 s (TICK_MS in app/src/components/Replay.tsx).
const ROOM = { src: "room/room-walk.mp4", iw: 1604, ih: 1206, w: 980 };
const ROOM_A_FROM = 10; // just before Play: moves 1 to 3
const ROOM_B_FROM = 1245; // move 16, then "Done · 17 moves, 16 blocked"
const ROOM_CUT = 290;

const WalkScene: React.FC = () => {
  const f = useCurrentFrame();
  const s = ROOM.w / ROOM.iw;
  const h = ROOM.ih * s;
  const b = interpolate(f, [ROOM_CUT, ROOM_CUT + 16], [0, 1], clamp);
  const skipO = interpolate(f, [ROOM_CUT - 6, ROOM_CUT + 4, ROOM_CUT + 40, ROOM_CUT + 54], [0, 1, 1, 0], clamp);
  const box: React.CSSProperties = {
    position: "absolute",
    left: 840,
    top: 150,
    width: ROOM.w,
    height: h,
    overflow: "hidden",
    borderRadius: 16,
    border: `2px solid ${C.line}`,
    boxShadow: "0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(182,255,59,0.08)",
    background: C.bg,
  };
  return (
    <Scene dur={D.walk} chapter={2}>
      <Side eyebrow="Tab 5 · Walk the moves" title="Every move, walked in a 3D room">
        <Line at={20}>Press Play and a zombie teacher walks the plan: to the shelf, picks up the bottle, carries it to its new cabinet, sets it down.</Line>
        <Line at={130}>Each label reads “name | hazard symbols”. The move is written under the room.</Line>
        <Line at={200}>
          <b style={{ color: C.danger }}>Shelf D holds the explosive.</b> It gets a red ring, and nothing moves into or out of it.
        </Line>
      </Side>
      <div style={box}>
        <Sequence durationInFrames={ROOM_CUT + 20}>
          <Video src={staticFile(ROOM.src)} trimBefore={ROOM_A_FROM} muted style={{ width: ROOM.w, height: h }} />
        </Sequence>
        <Sequence from={ROOM_CUT}>
          <div style={{ position: "absolute", inset: 0, opacity: b }}>
            <Video src={staticFile(ROOM.src)} trimBefore={ROOM_B_FROM} muted style={{ width: ROOM.w, height: h }} />
          </div>
        </Sequence>
        <Highlight r={{ x: 762, y: 597, w: 348, h: 58, at: 200, until: ROOM_CUT - 10, color: C.danger }} s={s} />
        <Highlight r={{ x: 0, y: 1135, w: 1100, h: 60, at: 130, until: 195 }} s={s} />
        <div
          style={{
            position: "absolute",
            right: 24,
            top: 70,
            opacity: skipO,
            fontFamily: mono,
            fontSize: 26,
            color: C.bg,
            background: C.acid,
            borderRadius: 8,
            padding: "6px 14px",
          }}
        >
          skip ahead to move 16 of 17
        </div>
      </div>
    </Scene>
  );
};

const MAP: [string, string][] = [
  ["variable", "a storage group of bottles"],
  ["interference", "an incompatible pair (EPA chart)"],
  ["register", "a cabinet or shelf"],
  ["spill", "a bottle with no safe place"],
];

const GraphScene: React.FC = () => (
  <Scene dur={D.graph} chapter={3}>
    <Side eyebrow="Tab 3 · Interference graph" title="The stitch: a compiler's register allocator">
      <div style={{ fontFamily: mono, fontSize: 22, color: C.muted, display: "flex", marginBottom: 14 }}>
        <span style={{ width: 250 }}>COMPILER</span>
        <span>STOCKROOM</span>
      </div>
      {MAP.map(([a, b], i) => (
        <Reveal key={a} at={40 + i * 70} style={{ display: "flex", alignItems: "baseline", borderTop: `1px solid ${C.line}`, padding: "16px 0" }}>
          <span style={{ width: 250, fontFamily: mono, fontSize: 30, color: C.acid }}>{a}</span>
          <span style={{ fontFamily: sans, fontSize: 31, color: C.ink }}>{b}</span>
        </Reveal>
      ))}
      <Line at={330}>Graph coloring finds a safe cabinet for each group.</Line>
    </Side>
    <Shot
      src="shots/05-graph.png"
      iw={800}
      ih={774}
      x={900}
      y={90}
      w={900}
      h={880}
      hl={[
        { x: 360, y: 125, w: 80, h: 80, at: 40, until: 105 },
        { x: 60, y: 120, w: 680, h: 470, at: 110, until: 175, color: C.danger },
        { x: 10, y: 618, w: 780, h: 52, at: 180, until: 245 },
        { x: 198, y: 418, w: 76, h: 76, at: 250, color: C.danger },
        { x: 270, y: 152, w: 72, h: 72, at: 250, color: C.danger },
      ]}
    />
  </Scene>
);

const TraceScene: React.FC = () => (
  <Scene dur={D.trace} chapter={3}>
    <Side eyebrow="Tab 4 · Allocation trace" title="Every decision, in order">
      <Line at={20}>The trace reads like a compiler's allocation log.</Line>
      <Line at={70}>It starts with the two bottles IGOR refuses to place.</Line>
      <Line at={140}>Then each bottle gets a cabinet, or spills with a reason.</Line>
      <Line at={210}>A seeded random generator keeps the plan the same on every run.</Line>
    </Side>
    <Shot
      src="shots/06-trace.png"
      iw={800}
      ih={729}
      x={840}
      y={90}
      w={980}
      h={880}
      hl={[
        { x: 10, y: 110, w: 610, h: 44, at: 70, until: 135, color: C.danger },
        { x: 10, y: 155, w: 430, h: 80, at: 140 },
        { x: 10, y: 581, w: 770, h: 44, at: 160, color: C.danger },
      ]}
    />
  </Scene>
);

const UnknownScene: React.FC = () => {
  const f = useCurrentFrame();
  const a = interpolate(f, [130, 146], [1, 0], clamp);
  const b = Math.min(interpolate(f, [130, 146], [0, 1], clamp), interpolate(f, [270, 286], [1, 0], clamp));
  const c = interpolate(f, [270, 286], [0, 1], clamp);
  return (
    <Scene dur={D.unknown} chapter={4}>
      <Side eyebrow="Safety · No guessing" title="Groups are set by hand">
        <Line at={20}>The storage group for each of 125 chemicals is set by hand from the EPA chart.</Line>
        <Line at={80}>Zinc chloride is not on that list.</Line>
        <Line at={145}>PubChem returns H314, corrosive. That code covers acids and bases, so IGOR makes no guess.</Line>
        <Line at={285}>The bottle stays unplaced until the teacher picks a group.</Line>
      </Side>
      <Shot src="shots/07-unknown.png" iw={402} ih={151} x={860} y={300} w={940} h={880} opacity={a} hl={[{ x: 290, y: 36, w: 100, h: 28, at: 90 }]} />
      <Shot
        src="shots/07-unknown-pubchem.png"
        iw={402}
        ih={257}
        x={860}
        y={200}
        w={940}
        h={880}
        opacity={b}
        hl={[
          { x: 12, y: 100, w: 380, h: 40, at: 170 },
          { x: 12, y: 142, w: 380, h: 40, at: 210 },
        ]}
      />
      <Shot src="shots/07-plan-unclassified.png" iw={800} ih={312} x={860} y={330} w={940} h={880} opacity={c} hl={[{ x: 12, y: 122, w: 776, h: 30, at: 300 }]} />
    </Scene>
  );
};

const RULES = [
  "Never puts two incompatible groups in the same unit",
  "Never lets a store-alone chemical share a unit",
  "Honours per-chemical keep-apart rules",
  "Never exceeds a unit's capacity",
  "Never puts acids on metal shelves",
  "Accounts for every bottle: placed, or spilled with a reason",
  "Always spills explosives and unclassified bottles",
];

const TestsScene: React.FC = () => (
  <Scene dur={D.tests} chapter={4}>
    <div style={{ position: "absolute", left: 100, top: 110, width: 1720 }}>
      <Eyebrow>Safety · Property-based tests</Eyebrow>
      <Title>Each safety rule is checked on 300 random stockrooms</Title>
      {RULES.map((r, i) => (
        <Reveal key={r} at={30 + i * 20} style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 16 }}>
          <span style={{ fontFamily: mono, fontSize: 30, color: C.bg, background: C.acid, borderRadius: 8, padding: "0 10px" }}>✓</span>
          <span style={{ fontFamily: sans, fontSize: 34, color: C.ink }}>{r}</span>
        </Reveal>
      ))}
      <Reveal at={190}>
        <Src>fast-check · app/src/lib/allocate.property.test.ts · all 84 tests in 10 files pass</Src>
      </Reveal>
    </div>
  </Scene>
);

const PrintScene: React.FC = () => (
  <Scene dur={D.print} chapter={5}>
    <Side eyebrow="Print" title="Take the plan to the stockroom">
      <Line at={20}>“Print the plan” gives a plain page: each cabinet, each bottle, where it is now, and what needs attention.</Line>
    </Side>
    <Shot src="shots/08-print.png" iw={1920} ih={1458} x={840} y={90} w={980} h={880} scale={1} ox={310} pan={[{ frames: [30, 125], ys: [0, 578] }]} light />
  </Scene>
);

const WhyScene: React.FC = () => (
  <Scene dur={D.why} chapter={6}>
    <div style={{ position: "absolute", left: 100, top: 150, width: 1600 }}>
      <Eyebrow>Why this fits</Eyebrow>
      <Title size={72}>A register allocator answers the teacher's exact question</Title>
      <Line at={30}>It gives every variable a register, or says it can't and why. IGOR gives every bottle a cabinet, or says what to buy.</Line>
      <Line at={100}>Free, in the browser, no account. Rules from the EPA chart, hazard codes from PubChem, groups checked by hand.</Line>
    </div>
  </Scene>
);

const KIRO: [string, string][] = [
  ["Spec", "EARS requirements R1 to R7, a design that maps the compiler to the stockroom, and tasks"],
  ["Steering", "product.md, tech.md and safety.md: never guess a group from hazard codes"],
  ["Hooks", "Saving the allocator, matrix or dataset reruns the property tests in Docker"],
  ["Agent", "igor-safety-reviewer audited the table and matrix. Its critical findings became tasks 11.1 to 11.3"],
];

const CloseScene: React.FC = () => (
  <Scene dur={D.close} chapter={6}>
    <div style={{ position: "absolute", left: 100, top: 90, display: "flex", alignItems: "center", gap: 30 }}>
      <Diamond size={110} />
      <div>
        <div style={{ fontFamily: serif, fontWeight: 800, fontSize: 110, color: C.ink, lineHeight: 1 }}>IGOR</div>
        <div style={{ fontFamily: mono, fontSize: 26, color: C.acid, letterSpacing: 6, textTransform: "uppercase" }}>the stockroom lab assistant</div>
      </div>
    </div>
    <Reveal at={20} style={{ position: "absolute", left: 1150, top: 130, width: 680, fontFamily: sans, fontSize: 34, color: C.ink, textAlign: "right" }}>
      Live site link in the repo README
    </Reveal>
    <div style={{ position: "absolute", left: 100, top: 330, width: 1720 }}>
      <Eyebrow>Built with Kiro</Eyebrow>
      {KIRO.map(([k, v], i) => (
        <Reveal key={k} at={40 + i * 30} style={{ display: "flex", alignItems: "baseline", borderTop: `1px solid ${C.line}`, padding: "18px 0" }}>
          <span style={{ width: 220, fontFamily: mono, fontSize: 30, color: C.acid }}>{k}</span>
          <span style={{ fontFamily: sans, fontSize: 31, color: C.ink }}>{v}</span>
        </Reveal>
      ))}
      <Reveal at={190}>
        <div style={{ fontFamily: sans, fontSize: 26, color: C.muted, marginTop: 30 }}>
          IGOR gives advice, not certification. The Safety Data Sheet and your district's safety officer have the final word.
        </div>
      </Reveal>
    </div>
  </Scene>
);

export const IgorDemo: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <MusicBed />
    <Series>
      <Series.Sequence durationInFrames={D.title}><TitleScene /><SceneNarration n={1} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.user}><UserScene /><SceneNarration n={2} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.alpha}><AlphaScene /><SceneNarration n={3} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.app}><AppScene /><SceneNarration n={4} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.today}><TodayScene /><SceneNarration n={5} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.plan}><PlanScene /><SceneNarration n={6} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.tryit}><TryScene /><SceneNarration n={7} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.walk}><WalkScene /><SceneNarration n={8} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.graph}><GraphScene /><SceneNarration n={9} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.trace}><TraceScene /><SceneNarration n={10} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.unknown}><UnknownScene /><SceneNarration n={11} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.tests}><TestsScene /><SceneNarration n={12} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.print}><PrintScene /><SceneNarration n={13} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.why}><WhyScene /><SceneNarration n={14} /></Series.Sequence>
      <Series.Sequence durationInFrames={D.close}><CloseScene /><SceneNarration n={15} /></Series.Sequence>
    </Series>
  </AbsoluteFill>
);
