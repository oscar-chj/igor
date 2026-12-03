import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadSans } from "@remotion/google-fonts/IBMPlexSans";
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";

// Devpost gallery thumbnail. Devpost asks for a 3:2 ratio (help.devpost.com/article/126).
export const THUMB_W = 1500;
export const THUMB_H = 1000;

const serif = loadSerif("normal", { weights: ["800"], subsets: ["latin"] }).fontFamily;
const sans = loadSans("normal", { weights: ["500", "600"], subsets: ["latin"] }).fontFamily;
const mono = loadMono("normal", { weights: ["600"], subsets: ["latin"] }).fontFamily;

const C = { bg: "#070a08", ink: "#e6efe7", muted: "#a9bcae", acid: "#b6ff3b", danger: "#ff3b5c" };

// Crop of the real interference graph screenshot (1600x1548), centred on the node ring.
const CROP = { x: 300, y: 220, size: 1000 };
const SHOW = 860;
const k = SHOW / CROP.size;

export const Thumbnail = () => (
  <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute",
        right: 0,
        top: (THUMB_H - SHOW) / 2,
        width: SHOW,
        height: SHOW,
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(182,255,59,0.16) 0%, rgba(182,255,59,0) 62%)",
      }}
    />
    <div
      style={{
        position: "absolute",
        right: 0,
        top: (THUMB_H - SHOW) / 2,
        width: SHOW,
        height: SHOW,
        overflow: "hidden",
        WebkitMaskImage: "radial-gradient(circle, black 58%, transparent 71%)",
        maskImage: "radial-gradient(circle, black 58%, transparent 71%)",
      }}
    >
      <Img
        src={staticFile("shots/05-graph.png")}
        style={{ position: "absolute", width: 1600 * k, left: -CROP.x * k, top: -CROP.y * k }}
      />
    </div>

    <div style={{ position: "absolute", left: 80, top: 82, width: 640 }}>
      <div style={{ fontFamily: mono, fontWeight: 600, fontSize: 26, letterSpacing: 5, color: C.acid }}>
        IGOR · KIROWEEN 2026
      </div>
      <div style={{ fontFamily: serif, fontWeight: 800, fontSize: 104, lineHeight: 1.0, color: C.ink, marginTop: 40 }}>
        A <span style={{ color: C.acid }}>compiler</span>
        <br />
        shelves the
        <br />
        chem lab.
      </div>
      <div
        style={{
          marginTop: 64,
          display: "flex",
          alignItems: "center",
          gap: 26,
          padding: "22px 28px",
          border: `3px solid ${C.danger}`,
          borderRadius: 18,
          background: "rgba(255,59,92,0.10)",
          width: 560,
        }}
      >
        <div style={{ fontFamily: serif, fontWeight: 800, fontSize: 84, color: C.danger, lineHeight: 1 }}>48%</div>
        <div style={{ fontFamily: sans, fontWeight: 500, fontSize: 28, lineHeight: 1.3, color: C.ink }}>
          of inspected NJ schools stored incompatible chemicals together
        </div>
      </div>
    </div>

  </AbsoluteFill>
);
