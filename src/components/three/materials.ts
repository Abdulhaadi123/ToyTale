import * as THREE from "three";

/**
 * Procedural materials. Everything is drawn onto small canvases at runtime, so
 * the 3D layer adds zero image downloads. Client-only (imported by canvases that
 * are loaded with ssr: false).
 */

export const PALETTE = {
  clay: "#c8553d",
  clayDeep: "#98382a",
  mustard: "#e3a53b",
  sage: "#8aab94",
  sageDeep: "#3f6b57",
  sky: "#a9cade",
  skyDeep: "#5a8cb3",
  ink: "#1b2742",
  blush: "#f1c1b0",
  cream: "#efe4cc",
  beech: "#d9ab70",
  rose: "#d99a98",
  butter: "#f2d48a",
  brass: "#c9a24a",
} as const;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, g: canvas.getContext("2d")! };
}

function finish(canvas: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Beechwood: warm base, long wavering grain lines, a few darker figures. */
export function makeWoodTexture(base: string = PALETTE.beech, seed = 7) {
  const rand = mulberry32(seed);
  const S = 512;
  const { canvas, g } = makeCanvas(S, S);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);

  // soft broad tonal variation
  for (let i = 0; i < 14; i++) {
    const x = rand() * S;
    const w = 30 + rand() * 90;
    const grad = g.createLinearGradient(x - w, 0, x + w, 0);
    const dark = rand() > 0.5;
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.5, dark ? "rgba(120,72,30,0.07)" : "rgba(255,240,210,0.08)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(x - w, 0, w * 2, S);
  }

  // fine grain
  for (let i = 0; i < 260; i++) {
    const x0 = rand() * S;
    const dark = rand() > 0.42;
    const alpha = 0.035 + rand() * 0.085;
    g.strokeStyle = dark ? `rgba(98,58,22,${alpha})` : `rgba(255,238,205,${alpha * 0.9})`;
    g.lineWidth = 0.5 + rand() * 1.8;
    g.beginPath();
    let x = x0;
    g.moveTo(x, 0);
    for (let y = 0; y <= S; y += 24) {
      x += (rand() - 0.5) * 3.2;
      g.lineTo(x, y);
    }
    g.stroke();
  }

  // a couple of cathedral arcs
  for (let i = 0; i < 3; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    for (let r = 6; r < 46; r += 5) {
      g.strokeStyle = `rgba(110,66,26,${0.05 + rand() * 0.04})`;
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(cx, cy, r * 0.55, r * 2.4, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // speckle
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(80,48,20,${rand() * 0.05})`;
    g.fillRect(rand() * S, rand() * S, 1, 1 + rand() * 2);
  }
  return finish(canvas);
}

/** Quilted cotton top of the discovery cube: soft vertical ribs. */
export function makeFabricTexture() {
  const S = 256;
  const { canvas, g } = makeCanvas(S, S);
  g.fillStyle = "#efe3cb";
  g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 16) {
    const grad = g.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, "rgba(120,90,50,0.16)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.18)");
    grad.addColorStop(1, "rgba(120,90,50,0.16)");
    g.fillStyle = grad;
    g.fillRect(x, 0, 16, S);
  }
  const rand = mulberry32(3);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(90,70,40,${rand() * 0.05})`;
    g.fillRect(rand() * S, rand() * S, 1, 1);
  }
  return finish(canvas);
}

/** A painted blue-green Earth for the orbit board. */
export function makeEarthTexture() {
  const rand = mulberry32(11);
  const { canvas, g } = makeCanvas(512, 256);
  g.fillStyle = "#2f64b0";
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#4f9a5f";
  for (let i = 0; i < 9; i++) {
    const cx = rand() * 512;
    const cy = 50 + rand() * 156;
    g.beginPath();
    for (let a = 0; a < Math.PI * 2; a += 0.5) {
      const r = 24 + rand() * 40;
      const x = cx + Math.cos(a) * r * 1.4;
      const y = cy + Math.sin(a) * r * 0.8;
      if (a === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  }
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.fillRect(0, 0, 512, 14);
  g.fillRect(0, 242, 512, 14);
  return finish(canvas, false);
}

/** Horizontal bands for a gas-giant sphere. */
export function makeBandTexture(colors: string[]) {
  const { canvas, g } = makeCanvas(256, 256);
  const h = 256 / colors.length;
  colors.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(0, i * h, 256, h + 1);
  });
  return finish(canvas, false);
}

export function makeArrowTexture(kind: "up" | "left" | "right" | "loop", color: string) {
  const { canvas, g } = makeCanvas(128, 128);
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 14;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  if (kind === "up") {
    g.moveTo(64, 100);
    g.lineTo(64, 36);
    g.stroke();
    g.beginPath();
    g.moveTo(36, 62);
    g.lineTo(64, 30);
    g.lineTo(92, 62);
    g.stroke();
  } else if (kind === "left" || kind === "right") {
    const s = kind === "left" ? -1 : 1;
    g.moveTo(64 - s * 32, 90);
    g.quadraticCurveTo(64 - s * 32, 40, 64 + s * 16, 40);
    g.stroke();
    g.beginPath();
    g.moveTo(64 + s * 2, 18);
    g.lineTo(64 + s * 30, 40);
    g.lineTo(64 + s * 2, 62);
    g.stroke();
  } else {
    g.arc(64, 64, 32, Math.PI * 0.2, Math.PI * 1.7);
    g.stroke();
    g.beginPath();
    g.moveTo(88, 20);
    g.lineTo(96, 48);
    g.lineTo(68, 44);
    g.stroke();
  }
  return finish(canvas, false);
}

/* -------------------------------------------------------------------------- */

export interface Mats {
  wood: THREE.MeshStandardMaterial;
  woodPale: THREE.MeshStandardMaterial;
  fabric: THREE.MeshStandardMaterial;
  clay: THREE.MeshStandardMaterial;
  mustard: THREE.MeshStandardMaterial;
  sage: THREE.MeshStandardMaterial;
  sageLight: THREE.MeshStandardMaterial;
  sky: THREE.MeshStandardMaterial;
  skyDeep: THREE.MeshStandardMaterial;
  ink: THREE.MeshStandardMaterial;
  blush: THREE.MeshStandardMaterial;
  cream: THREE.MeshStandardMaterial;
  rose: THREE.MeshStandardMaterial;
  butter: THREE.MeshStandardMaterial;
  coral: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  mirror: THREE.MeshStandardMaterial;
  earth: THREE.MeshStandardMaterial;
  gasGiant: THREE.MeshStandardMaterial;
  groove: THREE.MeshStandardMaterial;
}

let cache: Mats | null = null;

export function getMats(): Mats {
  if (cache) return cache;
  const paint = (hex: string, roughness = 0.58) =>
    new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0 });
  cache = {
    wood: new THREE.MeshStandardMaterial({
      map: makeWoodTexture(PALETTE.beech, 7),
      roughness: 0.6,
    }),
    woodPale: new THREE.MeshStandardMaterial({
      map: makeWoodTexture("#e6c493", 19),
      roughness: 0.58,
    }),
    fabric: new THREE.MeshStandardMaterial({ map: makeFabricTexture(), roughness: 0.96 }),
    clay: paint(PALETTE.clay),
    mustard: paint(PALETTE.mustard),
    sage: paint(PALETTE.sage),
    sageLight: paint("#a9c4b0"),
    sky: paint(PALETTE.sky),
    skyDeep: paint(PALETTE.skyDeep),
    ink: paint(PALETTE.ink, 0.5),
    blush: paint(PALETTE.blush),
    cream: paint(PALETTE.cream, 0.7),
    rose: paint(PALETTE.rose),
    butter: paint(PALETTE.butter),
    coral: paint("#e07a62"),
    brass: new THREE.MeshStandardMaterial({
      color: PALETTE.brass,
      metalness: 0.85,
      roughness: 0.34,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: "#e0a93a",
      metalness: 0.55,
      roughness: 0.38,
    }),
    rubber: new THREE.MeshStandardMaterial({ color: "#23232b", roughness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({
      color: "#f6dcae",
      emissive: new THREE.Color("#ffb347"),
      emissiveIntensity: 0.9,
      roughness: 0.25,
      transparent: true,
      opacity: 0.92,
    }),
    mirror: new THREE.MeshStandardMaterial({
      color: "#dfe6ea",
      metalness: 1,
      roughness: 0.08,
    }),
    earth: new THREE.MeshStandardMaterial({ map: makeEarthTexture(), roughness: 0.5 }),
    gasGiant: new THREE.MeshStandardMaterial({
      map: makeBandTexture(["#d9a05b", "#c8795a", "#e8c07a", "#c8795a", "#d9a05b"]),
      roughness: 0.5,
    }),
    groove: new THREE.MeshStandardMaterial({ color: "#9a6a38", roughness: 0.9 }),
  };
  return cache;
}

/* -------------------------------------------------------------------------- */
/*  Geometry helpers                                                          */
/* -------------------------------------------------------------------------- */

/** A chunky half-ring (the rainbow arches). */
export function archGeometry(outer: number, inner: number, depth: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, outer, 0, Math.PI, false);
  s.lineTo(-inner, 0);
  s.absarc(0, 0, inner, Math.PI, 0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.022,
    bevelThickness: 0.022,
    curveSegments: 64,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Flat gear with trapezoid teeth and a centre hole. */
export function gearGeometry(teeth: number, outer: number, inner: number, depth: number) {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let k = 0; k < teeth; k++) {
    const a = k * step;
    const pts: [number, number][] = [
      [a + step * 0.04, inner],
      [a + step * 0.2, outer],
      [a + step * 0.5, outer],
      [a + step * 0.66, inner],
    ];
    pts.forEach(([ang, r], i) => {
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      if (k === 0 && i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner * 0.22, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    curveSegments: 10,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Lathe segment with softly rounded edges: radius at bottom / top and height. */
export function segmentGeometry(rb: number, rt: number, h: number, round = 0.045) {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(rb - round, 0),
    new THREE.Vector2(rb, round),
    new THREE.Vector2(rt, h - round),
    new THREE.Vector2(rt - round, h),
    new THREE.Vector2(0.001, h),
  ];
  return new THREE.LatheGeometry(pts, 56);
}

export function noseGeometry(radius: number, h: number) {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0), new THREE.Vector2(radius - 0.04, 0), new THREE.Vector2(radius, 0.04)];
  const n = 14;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    // ogive-ish profile
    const r = radius * Math.sqrt(1 - Math.pow(t, 1.7));
    pts.push(new THREE.Vector2(Math.max(r, 0.001), 0.04 + t * (h - 0.04)));
  }
  return new THREE.LatheGeometry(pts, 56);
}

export function finGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.62);
  s.quadraticCurveTo(0.5, 0.42, 0.7, -0.1);
  s.lineTo(0.56, -0.2);
  s.lineTo(0, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    curveSegments: 18,
  });
  g.translate(0, 0, -0.05);
  return g;
}

export function starGeometry(outer: number, inner: number, depth: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}
