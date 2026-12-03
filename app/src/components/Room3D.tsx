// The 3D storage room for the move replay. A zombie teacher walks each move: to the source,
// picks the bottle up, carries it to the destination and sets it down. One move is one walk.
// All three.js work happens inside effects, so this module is safe to import in node.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { fitView, type View } from "../lib/camera";
import { GROUP_INFO } from "../lib/groups";
import { describeSpot, NONE, plural, type Sequence } from "../lib/moves";
import {
  BENCH,
  BOTTLE_HEIGHT,
  bottleSlot,
  DROP_MS,
  PICK_MS,
  WALK_MS,
  footprintOf,
  frontOf,
  onBench,
  pathLength,
  pointAlong,
  roomLayout,
  walkPath,
  type Point,
  type SlotKind,
} from "../lib/room";
import type { Bottle, Unit } from "../lib/types";
import { labelName, unitSymbols, withFrozen } from "../lib/unitLabel";
import { UnitSymbolIcon } from "./HazardIcon";

interface Props {
  seq: Sequence;
  index: number;
  bottles: Bottle[];
  units: Unit[];
}

interface Controller {
  show(seq: Sequence, index: number, bottles: Bottle[], animate: boolean): void;
}

interface LabelBox {
  spot: string;
  el: HTMLButtonElement;
  w: number;
  h: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  behind: boolean;
}

interface Label {
  spot: string;
  left: number;
  top: number;
}

const FILES = {
  zombie: "models/characters/character-zombie.glb",
  shelf: "models/shop/shelf-end.glb",
  cabinet: "models/shop/freezers-standing.glb",
  floor: "models/shop/floor.glb",
  wall: "models/shop/wall.glb",
  door: "models/shop/wall-door-rotate.glb",
  bench: "models/shop/clothing-table.glb",
} as const;
type ModelKey = keyof typeof FILES;

const BENCH_NAME = "Bench by the door";
// Matches --panel in styles.css, so the room sits in the page.
const BG = "#101812";
const ACID = "#b6ff3b";
const DANGER = "#ff3b5c";
// Multipliers on the Kenney colormap: dark lab floor and walls, a lighter wooden bench.
const FLOOR_TINT = "#2c3a31";
const WALL_TINT = "#3b4a40";
const BENCH_TINT = "#e8dcc4";
// 30% smaller than the first cut (2.3), so the teacher sits in scale with the shelves.
const TEACHER_SCALE = 1.61;
const FRAME_MS = 30;
// Items baked into the shop models (shelf stock, clothes on the table). Removed so only IGOR's bottles show.
const BUILT_IN_ITEM = /^(bottle|carton|box|bag|clothing(?!-table))/i;
// Height of a label button with a 24 px symbol, in CSS px. The overview leaves room for it.
const LABEL_PX = 34;
// The carried bottle, held in both hands below the big head: height of its base above the torso joint,
// and distance in front of it.
const HOLD_UP = 0.06;
const HOLD_OUT = 0.24;

type Kind = SlotKind;
// Height of the top of each kind of unit, from the models. Labels float just above it.
const TOP: Record<Kind, number> = { shelf: 1.05, cabinet: 0.9, bench: 0.45 };
const LABEL_LIFT = BOTTLE_HEIGHT + 0.12;
// The carried bottle is drawn this much larger than shelf bottles, so it reads in the teacher's hands.
const CARRY_SCALE = 1.5;
// Height of the teacher's head, after scaling. The bottle is carried below it.
const TEACHER_TOP = 0.671 * TEACHER_SCALE + 0.03;
const FADE_OPACITY = 0.3;
// Points on the teacher checked for occlusion: [offset along screen right, height].
// Sides cover the body's width at the teacher's scale; the last probe is the carried bottle.
const PROBES: [number, number][] = [
  ...[0.1, 0.35, 0.65, 0.9].flatMap((y): [number, number][] => [
    [-0.25, y],
    [0, y],
    [0.25, y],
  ]),
  [0, TEACHER_TOP - 0.1],
];

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function disposeObject(root: THREE.Object3D, geometries: Set<THREE.BufferGeometry>, materials: Set<THREE.Material>) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const m = mesh.material;
    if (Array.isArray(m)) m.forEach((x) => materials.add(x));
    else if (m) materials.add(m);
  });
}

export default function Room3D({ seq, index, bottles, units }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrl = useRef<Controller | null>(null);
  const prev = useRef<{ seq: Sequence; index: number } | null>(null);
  const latest = useRef({ seq, index, bottles });
  latest.current = { seq, index, bottles };
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [labels, setLabels] = useState<Label[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  // Label buttons and their screen rectangles (CSS px, relative to the canvas), for the fade test.
  const labelEls = useRef(new Map<string, HTMLButtonElement>());
  const labelBoxes = useRef<LabelBox[]>([]);
  // Rebuild the room only when the units themselves change, not when the array is recreated.
  const unitsKey = units.map((u) => `${u.id}:${u.type}`).join("|");
  const room = useMemo(() => {
    const kinds = new Map<string, "shelf" | "cabinet">(units.map((u) => [u.id, u.type === "shelf" ? "shelf" : "cabinet"]));
    return { layout: roomLayout(units), kinds };
  }, [unitsKey]);
  const { layout } = room;

  // Build the scene once per set of units.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let raf = 0;
    setStatus("loading");
    prev.current = null;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setError("This browser cannot draw 3D (WebGL is off). The move list below still works.");
      setStatus("error");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG);
    // A dim lab: low ambient, one key light, a green rim, and light fog toward the back.
    scene.fog = new THREE.Fog(BG, 24, 44);
    scene.add(new THREE.HemisphereLight(0xcfe3d4, 0x0a100c, 0.75));
    const sun = new THREE.DirectionalLight(0xfff6e8, 2.1);
    sun.position.set(4, 9, 6);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(ACID, 0.8);
    rim.position.set(-6, 4, -2);
    scene.add(rim);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    const { bounds } = layout;
    const center = new THREE.Vector3((bounds.minX + bounds.maxX) / 2, 0, (bounds.minZ + bounds.maxZ) / 2);
    camera.position.copy(center).add(new THREE.Vector3(12, 17, 12));
    camera.lookAt(center);
    camera.updateMatrixWorld();

    const ownGeometries = new Set<THREE.BufferGeometry>();
    const ownMaterials = new Set<THREE.Material>();
    const gltfs: GLTF[] = [];
    let mixer: THREE.AnimationMixer | null = null;

    const kindOf = (spot: string): Kind => (spot === BENCH ? "bench" : (room.kinds.get(spot) ?? "cabinet"));
    const labelY = (spot: string) => TOP[kindOf(spot)] + LABEL_LIFT;
    // Size of the canvas in CSS pixels, for screen-space tests in the frame loop.
    let pxW = 0;
    let pxH = 0;
    // Points the view must show: every unit with its label and floor overflow, and the aisles
    // with the teacher standing on them. The bare floor corners may be cut off.
    const content: THREE.Vector3[] = [];
    for (const spot of [...layout.units.keys(), BENCH]) {
      const f = footprintOf(layout, spot);
      for (const x of [f.x - f.w / 2, f.x + f.w / 2])
        for (const z of [f.z - f.d / 2, f.z + f.d / 2 + 0.35])
          for (const y of [0, labelY(spot)]) content.push(new THREE.Vector3(x, y, z));
    }
    for (const s of layout.aisles)
      for (const p of [s.a, s.b])
        for (const dx of [-0.4, 0.4])
          for (const dz of [-0.4, 0.4]) for (const y of [0, TEACHER_TOP]) content.push(new THREE.Vector3(p.x + dx, y, p.z + dz));

    const fit = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w === 0 || h === 0) return;
      [pxW, pxH] = [w, h];
      renderer.setSize(w, h);
      const inv = camera.matrixWorldInverse;
      const v = new THREE.Vector3();
      const pts = content.map((p) => {
        v.copy(p).applyMatrix4(inv);
        return { x: v.x, y: v.y };
      });
      applyView(fitView(pts, w, h, LABEL_PX));
      const spots = [...layout.units.keys(), BENCH];
      setLabels(
        spots.map((spot) => {
          const { left, top } = labelAt(spot);
          return { spot, left, top };
        }),
      );
      renderer.render(scene, camera);
    };
    // The camera's view rectangle: the whole room, fixed. The camera does not move during a walk.
    const applyView = (view: View) => {
      Object.assign(camera, { left: view.cx - view.w / 2, right: view.cx + view.w / 2, top: view.cy + view.h / 2, bottom: view.cy - view.h / 2 });
      camera.updateProjectionMatrix();
    };
    // Label anchors: above the back edge, so a label does not cover bottles standing on top of the unit.
    const anchorsAt = new Map<string, THREE.Vector3>();
    for (const spot of [...layout.units.keys(), BENCH]) {
      const f = footprintOf(layout, spot);
      anchorsAt.set(spot, new THREE.Vector3(f.x, labelY(spot), f.z - f.d / 2));
    }
    const projected = new THREE.Vector3();
    const labelAt = (spot: string) => {
      projected.copy(anchorsAt.get(spot)!).project(camera);
      return { left: ((projected.x + 1) / 2) * pxW, top: ((1 - projected.y) / 2) * pxH };
    };
    const ro = new ResizeObserver(fit);
    ro.observe(host);

    // Advances the walk, if one is running. Set by build().
    let step: (now: number) => void = () => {};
    // Fades units and labels that hide the teacher. Set by build().
    let fade: () => void = () => {};
    const loader = new GLTFLoader();
    const base = import.meta.env.BASE_URL;
    const keys = Object.keys(FILES) as ModelKey[];
    Promise.all(keys.map((k) => loader.loadAsync(`${base}${FILES[k]}`)))
      .then((loaded) => {
        gltfs.push(...loaded);
        if (disposed) return;
        const model = Object.fromEntries(keys.map((k, i) => [k, loaded[i]])) as Record<ModelKey, GLTF>;
        ctrl.current = build(model);
        // Draw the current frame right away, before React catches up.
        const now = latest.current;
        ctrl.current.show(now.seq, now.index, now.bottles, false);
        setStatus("ready");
        fit();
        let last = performance.now();
        const tick = (now: number) => {
          if (disposed) return;
          raf = requestAnimationFrame(tick);
          // About 30 frames a second is enough for the walk and leaves room for React.
          if (now - last < FRAME_MS) return;
          const dt = Math.min(0.1, (now - last) / 1000);
          last = now;
          mixer?.update(dt);
          step(now);
          fade();
          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(tick);
      })
      .catch((e: unknown) => {
        if (disposed) return;
        setError(`The 3D room did not load (${e instanceof Error ? e.message : String(e)}). The move list below still works.`);
        setStatus("error");
      });


    function build(model: Record<ModelKey, GLTF>): Controller {
      // Gives every mesh under `root` its own copy of its material, changed by `edit`. GLTF clones share
      // materials, so this restyles one model everywhere it is used and leaves the file untouched.
      const restyle = (root: THREE.Object3D, edit: (m: THREE.MeshStandardMaterial) => void) => {
        const copies = new Map<THREE.Material, THREE.Material>();
        root.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh || Array.isArray(mesh.material)) return;
          let c = copies.get(mesh.material);
          if (!c) {
            ownMaterials.add(mesh.material);
            c = mesh.material.clone();
            if (c instanceof THREE.MeshStandardMaterial) edit(c);
            copies.set(mesh.material, c);
            ownMaterials.add(c);
          }
          mesh.material = c;
        });
      };
      restyle(model.floor.scene, (m) => m.color.set(FLOOR_TINT));
      restyle(model.wall.scene, (m) => m.color.set(WALL_TINT));
      restyle(model.door.scene, (m) => m.color.set(WALL_TINT));
      restyle(model.bench.scene, (m) => m.color.set(BENCH_TINT));
      // The teacher glows a little, so it reads as a zombie in the dim lab.
      restyle(model.zombie.scene, (m) => {
        m.emissive.set(0xffffff);
        m.emissiveMap = m.map;
        m.emissiveIntensity = 0.35;
      });

      const tile = (key: ModelKey, x: number, z: number, rotY = 0) => {
        const o = model[key].scene.clone(true);
        o.position.set(x, 0, z);
        o.rotation.y = rotY;
        scene.add(o);
        return o;
      };
      // Floor and two walls, with the door in the left wall.
      for (let x = bounds.minX + 0.5; x < bounds.maxX + 0.5; x += 1)
        for (let z = bounds.minZ + 0.5; z < bounds.maxZ + 0.5; z += 1) tile("floor", x, z);
      for (let x = bounds.minX + 0.5; x < bounds.maxX + 0.5; x += 1) tile("wall", x, bounds.minZ - 0.3);
      const zs: number[] = [];
      for (let z = bounds.minZ + 0.5; z < bounds.maxZ + 0.5; z += 1) zs.push(z);
      const doorZ = zs.reduce((a, b) => (Math.abs(b - layout.door.z) < Math.abs(a - layout.door.z) ? b : a), zs[0]);
      for (const z of zs) tile(z === doorZ ? "door" : "wall", bounds.minX - 0.3, z, Math.PI / 2);
      // Phosphor-green trim along the top of both walls.
      const wallTop = new THREE.Box3().setFromObject(model.wall.scene).max.y;
      const trimMat = new THREE.MeshBasicMaterial({ color: ACID });
      ownMaterials.add(trimMat);
      const trim = (len: number, x: number, z: number, rotY: number) => {
        const g = new THREE.BoxGeometry(len, 0.03, 0.05);
        ownGeometries.add(g);
        const m = new THREE.Mesh(g, trimMat);
        m.position.set(x, wallTop + 0.015, z);
        m.rotation.y = rotY;
        scene.add(m);
      };
      const [lenX, lenZ] = [bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ];
      trim(lenX, (bounds.minX + bounds.maxX) / 2, bounds.minZ - 0.3, 0);
      trim(lenZ, bounds.minX - 0.3, (bounds.minZ + bounds.maxZ) / 2, Math.PI / 2);

      // Anchors: one group per unit and one for the bench. Bottles are children of an anchor.
      interface Anchor {
        group: THREE.Group;
        kind: Kind;
        ring: THREE.Mesh;
        /** World box of the unit model and the bottles on top, for the occlusion test. */
        box: THREE.Box3;
        faded: boolean;
      }
      const anchors = new Map<string, Anchor>();
      const ringGeo = new THREE.RingGeometry(0.62, 0.74, 40);
      const ringMat = new THREE.MeshBasicMaterial({ color: DANGER, side: THREE.DoubleSide });
      ownGeometries.add(ringGeo);
      ownMaterials.add(ringMat);
      const addAnchor = (spot: string, kind: Kind) => {
        const f = footprintOf(layout, spot);
        const group = new THREE.Group();
        group.position.set(f.x, 0, f.z);
        group.rotation.y = f.facing;
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, 0.02, 0);
        ring.visible = false;
        // The fade test casts rays at the unit's meshes; the floor ring never hides the teacher.
        ring.raycast = () => {};
        group.add(ring);
        scene.add(group);
        anchors.set(spot, { group, kind, ring, box: new THREE.Box3(), faded: false });
        return group;
      };
      for (const [id, kind] of room.kinds) {
        const o = model[kind].scene.clone(true);
        const items: THREE.Object3D[] = [];
        o.traverse((c) => {
          if (c !== o && BUILT_IN_ITEM.test(c.name)) items.push(c);
        });
        items.forEach((c) => c.removeFromParent());
        addAnchor(id, kind).add(o);
      }
      const items: THREE.Object3D[] = [];
      const bench = model.bench.scene.clone(true);
      bench.traverse((c) => {
        if (c !== bench && BUILT_IN_ITEM.test(c.name)) items.push(c);
      });
      items.forEach((c) => c.removeFromParent());
      bench.position.set(0, 0, -0.1);
      addAnchor(BENCH, "bench").add(bench);

      // Occlusion boxes, taken from the models before any bottle is added. Bottles on top add height.
      // The frozen ring is centred under the model.
      scene.updateMatrixWorld(true);
      const mid = new THREE.Vector3();
      for (const a of anchors.values()) {
        a.box.makeEmpty();
        for (const c of a.group.children) if (c !== a.ring) a.box.expandByObject(c);
        a.group.worldToLocal(a.box.getCenter(mid));
        a.ring.position.set(mid.x, 0.02, mid.z);
        a.box.max.y += BOTTLE_HEIGHT;
      }

      // Faded copies of materials, made once per material and reused. Swapping a mesh's material
      // fades that unit only, even though GLTF clones share their materials.
      const fadedOf = new Map<THREE.Material, THREE.Material>();
      const solidOf = new Map<THREE.Material, THREE.Material>();
      const faded = (m: THREE.Material) => {
        let f = fadedOf.get(m);
        if (!f) {
          f = m.clone();
          f.transparent = true;
          f.opacity = m.opacity * FADE_OPACITY;
          f.depthWrite = false;
          fadedOf.set(m, f);
          solidOf.set(f, m);
          ownMaterials.add(f);
        }
        return f;
      };
      const solid = (m: THREE.Material) => solidOf.get(m) ?? m;
      let fadeOn = false;
      let fadeRing: THREE.Object3D | null = null;
      const swap = (o: THREE.Object3D) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || o === fadeRing || Array.isArray(mesh.material)) return;
        mesh.material = fadeOn ? faded(solid(mesh.material)) : solid(mesh.material);
      };
      const setFaded = (a: Anchor, on: boolean) => {
        a.faded = on;
        fadeOn = on;
        fadeRing = a.ring;
        a.group.traverse(swap);
      };

      // Bottles: one mesh per bottle, colored by group, gray when it has none.
      const bottleGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.16, 12);
      bottleGeo.translate(0, 0.08, 0);
      ownGeometries.add(bottleGeo);
      const mats = new Map<string, THREE.MeshStandardMaterial>();
      const matFor = (b: Bottle) => {
        const color = b.group ? GROUP_INFO[b.group].color : "#8a8f8b";
        let m = mats.get(color);
        if (!m) {
          m = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0.25 });
          mats.set(color, m);
          ownMaterials.add(m);
        }
        return m;
      };
      const meshes = new Map<string, THREE.Mesh>();
      const meshFor = (b: Bottle) => {
        let m = meshes.get(b.id);
        if (!m) {
          m = new THREE.Mesh(bottleGeo, matFor(b));
          meshes.set(b.id, m);
        }
        m.material = matFor(b);
        return m;
      };
      const placeBottles = (at: Map<string, string>, list: Bottle[]) => {
        const keep = new Set(list.map((b) => b.id));
        for (const [id, m] of meshes) if (!keep.has(id)) m.removeFromParent();
        const count = new Map<string, number>();
        for (const b of list) {
          const spot = at.get(b.id) ?? NONE;
          const key = onBench(layout, spot) ? BENCH : spot;
          const a = anchors.get(key)!;
          const i = count.get(key) ?? 0;
          count.set(key, i + 1);
          const m = meshFor(b);
          a.group.add(m);
          const p = bottleSlot(a.kind, i);
          m.position.set(p.x, p.y, p.z);
          m.scale.setScalar(1);
        }
        for (const a of anchors.values()) if (a.faded) setFaded(a, true);
      };

      // The teacher.
      const zombie = model.zombie.scene;
      zombie.scale.setScalar(TEACHER_SCALE);
      const teacher = new THREE.Group();
      teacher.add(zombie);
      scene.add(teacher);
      // The carried bottle rides in the teacher's group, held at chest height in both hands to match
      // the arms-out carry pose. It follows the torso's bob every frame and stays upright.
      const torsoNode = zombie.getObjectByName("torso") ?? zombie;
      const torsoAt = new THREE.Vector3();
      const hold = (c: THREE.Object3D) => {
        torsoNode.getWorldPosition(torsoAt);
        teacher.worldToLocal(torsoAt);
        c.position.set(0, torsoAt.y + HOLD_UP, HOLD_OUT);
      };
      mixer = new THREE.AnimationMixer(zombie);
      const clip = (name: string) => model.zombie.animations.find((a) => a.name === name);
      const isArm = (t: THREE.KeyframeTrack) => /^arm-(left|right)\./.test(t.name);
      const walkClip = clip("walk");
      const holdClip = clip("holding-both");
      const clips: THREE.AnimationClip[] = [clip("idle"), walkClip, clip("pick-up")].filter((c): c is THREE.AnimationClip => !!c);
      if (walkClip && holdClip)
        clips.push(
          new THREE.AnimationClip("carry", walkClip.duration, [
            ...walkClip.tracks.filter((t) => !isArm(t)),
            ...holdClip.tracks.filter(isArm),
          ]),
        );
      const actions = new Map(clips.map((c) => [c.name, mixer!.clipAction(c)]));
      let current: THREE.AnimationAction | null = null;
      const play = (name: string, opts: { once?: number; instant?: boolean } = {}) => {
        const a = actions.get(name);
        if (!a || (a === current && !opts.once)) return;
        for (const other of actions.values()) if (other !== a && other !== current) other.stop();
        a.reset();
        a.setLoop(opts.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
        a.clampWhenFinished = !!opts.once;
        if (opts.once) a.setDuration(opts.once / 1000);
        else a.setEffectiveTimeScale(1);
        a.play();
        if (current && current !== a) {
          if (opts.instant) current.stop();
          else current.crossFadeTo(a, 0.15, false);
        }
        current = a;
      };
      // Turns the teacher to look straight at a unit from where it stands, so it reaches into it.
      const faceUnit = (spot: string) => {
        const f = footprintOf(layout, spot);
        faceDir({ x: f.x - teacher.position.x, z: f.z - teacher.position.z });
      };
      const faceDir = (d: Point) => {
        if (d.x !== 0 || d.z !== 0) teacher.rotation.y = Math.atan2(d.x, d.z);
      };

      let anim: {
        t0: number;
        leg1: Point[];
        leg2: Point[];
        t1: number;
        t2: number;
        carried: THREE.Mesh;
        from: string;
        to: string;
        phase: number;
        finish: () => void;
      } | null = null;

      const snap = (s: Sequence, i: number, list: Bottle[]) => {
        anim = null;
        placeBottles(s.frames[i].at, list);
        for (const [spot, a] of anchors)
          a.ring.visible = spot === BENCH ? [...s.frozen].some((f) => onBench(layout, f)) : s.frozen.has(spot);
        const rest = i > 0 ? frontOf(layout, s.steps[i - 1].to) : layout.bench.front;
        teacher.position.set(rest.x, 0, rest.z);
        faceUnit(i > 0 ? s.steps[i - 1].to : BENCH);
        play("idle", { instant: true });
      };

      step = (now: number) => {
        if (!anim) return;
        const e = now - anim.t0;
        const { t1, t2 } = anim;
        const at = (pts: Point[], f: number) => {
          const { p, dir } = pointAlong(pts, pathLength(pts) * f);
          teacher.position.set(p.x, 0, p.z);
          faceDir(dir);
        };
        const phase = e < t1 ? 0 : e < t1 + PICK_MS ? 1 : e < t1 + PICK_MS + t2 ? 2 : e < t1 + PICK_MS + t2 + DROP_MS ? 3 : 4;
        const entering = phase !== anim.phase;
        anim.phase = phase;
        if (phase === 0) {
          if (entering) play("walk");
          at(anim.leg1, e / t1);
        } else if (phase === 1) {
          at(anim.leg1, 1);
          faceUnit(anim.from);
          if (entering) play("pick-up", { once: PICK_MS });
        } else if (phase === 2) {
          const c = anim.carried;
          if (entering) {
            teacher.add(c);
            c.rotation.set(0, 0, 0);
            c.scale.setScalar(CARRY_SCALE);
            c.material = solid(c.material as THREE.Material);
            play("carry");
          }
          at(anim.leg2, (e - t1 - PICK_MS) / t2);
          hold(c);
        } else if (phase === 3) {
          at(anim.leg2, 1);
          faceUnit(anim.to);
          hold(anim.carried);
          if (entering) play("pick-up", { once: DROP_MS });
        } else anim.finish();
      };

      // Occlusion: a unit hides the teacher if a ray from a point on the teacher toward the camera
      // hits one of the unit's meshes (open shelves let most rays through). The box test first skips
      // units that are nowhere near the ray. Labels fade if their screen rectangle overlaps the teacher's.
      const toCamera = camera.getWorldDirection(new THREE.Vector3()).negate();
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
      const caster = new THREE.Raycaster();
      const ray = caster.ray;
      const hits: THREE.Intersection[] = [];
      const hit = new THREE.Vector3();
      const corner = new THREE.Vector3();
      const anchorList = [...anchors.values()];
      // Runs every frame, so it uses index loops and preallocated vectors only.
      fade = () => {
        const { x, z } = teacher.position;
        for (let k = 0; k < anchorList.length; k++) {
          const a = anchorList[k];
          let hidden = false;
          for (let j = 0; j < PROBES.length && !hidden; j++) {
            const side = PROBES[j][0];
            ray.origin.set(x + right.x * side, PROBES[j][1], z + right.z * side);
            ray.direction.copy(toCamera);
            if (ray.intersectBox(a.box, hit) === null) continue;
            hits.length = 0;
            caster.intersectObject(a.group, true, hits);
            hidden = hits.length > 0;
          }
          if (hidden !== a.faded) setFaded(a, hidden);
        }
        const boxes = labelBoxes.current;
        if (boxes.length === 0 || pxW === 0) return;
        let x0 = Infinity;
        let x1 = -Infinity;
        let y0 = Infinity;
        let y1 = -Infinity;
        for (let j = 0; j < 4; j++) {
          const side = j & 1 ? 0.32 : -0.32;
          corner.set(x + right.x * side, j & 2 ? TEACHER_TOP : 0, z + right.z * side).project(camera);
          const px = ((corner.x + 1) / 2) * pxW;
          const py = ((1 - corner.y) / 2) * pxH;
          x0 = Math.min(x0, px);
          x1 = Math.max(x1, px);
          y0 = Math.min(y0, py);
          y1 = Math.max(y1, py);
        }
        for (let k = 0; k < boxes.length; k++) {
          const b = boxes[k];
          const behind = b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0;
          if (behind !== b.behind) {
            b.behind = behind;
            b.el.classList.toggle("behind", behind);
          }
        }
      };
      return {
        show(s, i, list, animate) {
          if (!animate || i < 1 || !s.steps[i - 1]) {
            snap(s, i, list);
            return;
          }
          snap(s, i - 1, list);
          const st = s.steps[i - 1];
          const { points, pickup } = walkPath(layout, st.from, st.to, { x: teacher.position.x, z: teacher.position.z });
          const leg1 = points.slice(0, pickup + 1);
          const leg2 = points.slice(pickup);
          const [l1, l2] = [pathLength(leg1), pathLength(leg2)];
          const walking = WALK_MS - PICK_MS - DROP_MS;
          const total = l1 + l2;
          const carried = meshes.get(st.bottleId);
          if (!carried || total === 0) {
            snap(s, i, list);
            return;
          }
          anim = {
            t0: performance.now(),
            leg1,
            leg2,
            t1: (walking * l1) / total,
            t2: (walking * l2) / total,
            carried,
            from: st.from,
            to: st.to,
            phase: -1,
            finish: () => snap(s, i, list),
          };
        },
      };
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      mixer?.stopAllAction();
      ctrl.current = null;
      const geometries = new Set(ownGeometries);
      const materials = new Set(ownMaterials);
      disposeObject(scene, geometries, materials);
      for (const g of gltfs) disposeObject(g.scene, geometries, materials);
      const textures = new Set<THREE.Texture>();
      for (const m of materials) for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [room]);

  // Measure the label buttons after every render; React may have reset their classes.
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const h = host.getBoundingClientRect();
    labelBoxes.current = [...labelEls.current].map(([spot, el]) => {
      const r = el.getBoundingClientRect();
      return { spot, el, w: r.width, h: r.height, x0: r.left - h.left, x1: r.right - h.left, y0: r.top - h.top, y1: r.bottom - h.top, behind: el.classList.contains("behind") };
    });
  });

  // Show the current frame: animate one step forward, snap for anything else.
  useEffect(() => {
    const c = ctrl.current;
    if (status !== "ready" || !c) return;
    const p = prev.current;
    const animate = !!p && p.seq === seq && index === p.index + 1 && !prefersReducedMotion();
    prev.current = { seq, index };
    c.show(seq, index, bottles, animate);
  }, [status, seq, index, bottles]);

  const frame = seq.frames[index];
  const nameOf = (spot: string) => (spot === BENCH ? BENCH_NAME : (seq.labels.get(spot) ?? spot));
  const occupantsOf = (spot: string) => bottles.filter((b) => (frame?.at.get(b.id) ?? NONE) === spot);
  const benchSpots = frame ? [...new Set(bottles.map((b) => frame.at.get(b.id) ?? NONE))].filter((s) => onBench(layout, s)) : [];
  const spotsFor = (spot: string) => (spot === BENCH ? benchSpots : [spot]);
  const problemsAt = (spot: string) =>
    spotsFor(spot).reduce((n, s) => n + describeSpot(s, occupantsOf(s), units).length, 0);
  const countAt = (spot: string) => spotsFor(spot).reduce((n, s) => n + occupantsOf(s).length, 0);
  const frozenAt = (spot: string) => (spot === BENCH ? [...seq.frozen].some((f) => onBench(layout, f)) : seq.frozen.has(spot));

  return (
    <div className="room3d">
      <div className="room3d-canvas" ref={hostRef} />
      {status === "loading" && <p className="room3d-status">Loading the room…</p>}
      {status === "error" && (
        <p className="room3d-status error" role="alert">
          {error}
        </p>
      )}
      {status === "ready" &&
        labels.map(({ spot, left, top }) => {
          const n = problemsAt(spot);
          const frozen = frozenAt(spot);
          const name = nameOf(spot);
          const unit = units.find((u) => u.id === spot);
          const symbols = withFrozen(unit ? unitSymbols(unit) : [], frozen);
          return (
            <button
              key={spot}
              className={`room3d-label${frozen ? " frozen" : n > 0 ? " problem" : ""}`}
              style={{ left, top }}
              aria-expanded={selected === spot}
              aria-controls="room3d-panel"
              aria-label={`${labelName(name, symbols)}. ${plural(countAt(spot), "bottle")}. ${frozen ? "Holds an explosive." : plural(n, "problem")}`}
              onClick={() => setSelected(selected === spot ? null : spot)}
              ref={(el) => {
                if (el) labelEls.current.set(spot, el);
                else labelEls.current.delete(spot);
              }}
            >
              {name}
              {symbols.length > 0 && (
                <span className="room3d-symbols" aria-hidden="true">
                  <span className="room3d-sep">|</span>
                  {symbols.map((s) => (
                    <UnitSymbolIcon key={s.kind} symbol={s} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      {selected && frame && (
        <div className="room3d-panel" id="room3d-panel" role="region" aria-label={nameOf(selected)}>
          <div className="room3d-panel-head">
            <h4>{nameOf(selected)}</h4>
            <button className="ghost small" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
          {spotsFor(selected).length === 0 && <p className="muted">Nothing here.</p>}
          {spotsFor(selected).map((spot) => {
            const occ = occupantsOf(spot);
            const lines = describeSpot(spot, occ, units);
            return (
              <div key={spot}>
                {seq.frozen.has(spot) && (
                  <p className="room3d-frozen">Do not open or move anything in {nameOf(spot)}. It holds an explosive. Call hazmat.</p>
                )}
                {selected === BENCH && <h5>{nameOf(spot)}</h5>}
                {occ.length === 0 ? (
                  <p className="muted">No bottles here on this layout.</p>
                ) : (
                  <ul>
                    {occ.map((b) => (
                      <li key={b.id}>
                        <span className="room3d-swatch" style={{ background: b.group ? GROUP_INFO[b.group].color : "#8a8f8b" }} />
                        {b.name}, {b.group ? GROUP_INFO[b.group].label.toLowerCase() : "no group yet"}
                      </li>
                    ))}
                  </ul>
                )}
                {lines.length > 0 && (
                  <ul className="room3d-problems">
                    {lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
