import * as THREE from "three";

/** Figures for tables with a grim mood: heads, a hand, a cabin, a shotgun, bare trees, an old car. */

type V3 = readonly [number, number, number];
const paint = (color: string, roughness = 0.75, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const glow = (color: string) => new THREE.MeshBasicMaterial({ color });

function put(
  to: THREE.Object3D,
  g: THREE.BufferGeometry,
  m: THREE.Material,
  at: V3,
  s: V3 = [1, 1, 1],
) {
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(...at);
  mesh.scale.set(...s);
  mesh.castShadow = true;
  to.add(mesh);
  return mesh;
}
const ball = (to: THREE.Object3D, m: THREE.Material, r: number, at: V3, s?: V3) =>
  put(to, new THREE.SphereGeometry(r, 22, 16), m, at, s);
const box = (to: THREE.Object3D, m: THREE.Material, size: V3, at: V3) =>
  put(to, new THREE.BoxGeometry(...size), m, at);
/** A tube through these points, thinner towards its end. */
function limb(to: THREE.Object3D, m: THREE.Material, points: readonly V3[], r: number, end = r) {
  for (let i = 1; i < points.length; i++) {
    const a = new THREE.Vector3(...(points[i - 1] as V3));
    const b = new THREE.Vector3(...(points[i] as V3));
    const f = (k: number) => r + ((end - r) * k) / (points.length - 1);
    const g = new THREE.CylinderGeometry(
      f(i),
      f(i - 1),
      a.distanceTo(b),
      r < 1.1 ? 5 : 10,
      1,
      r < 1.1,
    );
    const mesh = put(to, g, m, [0, 0, 0]);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    if (r >= 1.1) ball(to, m, f(i), points[i] as V3);
  }
}

export interface HeadLook {
  skin: string;
  hair: string;
  /** Empty for closed eyes. */
  eyes: string;
  /** 0 closed – 1 wide open. */
  jaw: number;
  long?: boolean;
  blood?: boolean;
}
/** One continuous face: an egg whose surface is pushed in and out, and coloured by how deep it lies. */
function sculpt(look: HeadLook): THREE.Mesh {
  const g = new THREE.SphereGeometry(1, 72, 54);
  g.rotateX(Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors: number[] = [];
  const skin = new THREE.Color(look.skin);
  const bruise = new THREE.Color("#4a3a52");
  const rot = new THREE.Color("#5a6a3a");
  const dark = new THREE.Color("#120807");
  const gore = new THREE.Color("#5c0606");
  const open = look.jaw;
  const mouthAt = -0.5 - open * 0.08;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const face = Math.max(0, Math.min(1, -y * 1.6));
    const bump = (cx: number, cz: number, sx: number, sz: number) =>
      face * Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2);
    const pair = (cx: number, cz: number, sx: number, sz: number) =>
      bump(cx, cz, sx, sz) + bump(-cx, cz, sx, sz);
    const socket = pair(0.36, 0.08, 0.2, 0.15);
    const mouth = bump(0, mouthAt, 0.3 - open * 0.03, 0.05 + open * 0.17);
    const noise =
      Math.sin(x * 23 + z * 17) * Math.sin(z * 29 - y * 13) * 0.16 +
      Math.sin(x * 61 + y * 47) * Math.sin(z * 53) * 0.08;
    let r = 0;
    r -= socket * 2.7;
    r += pair(0.3, 0.3, 0.26, 0.09) * 1.5;
    r += pair(0.56, -0.12, 0.16, 0.12) * 1.5;
    r -= pair(0.52, -0.46, 0.17, 0.2) * 2.3;
    r += bump(0, 0.06, 0.08, 0.2) * 1.4 + bump(0, -0.16, 0.12, 0.1) * 3;
    r -= mouth * (1.2 + open * 4.2);
    r += bump(0, -0.86, 0.24, 0.12) * 1.8;
    r -= pair(0.8, 0.36, 0.2, 0.25) * 1.1;
    // Furrows over the brow and from the nose down past the mouth.
    r -= pair(0.3, -0.3, 0.05, 0.16) * 0.9;
    r += Math.sin(z * 46) * bump(0, 0.48, 0.5, 0.13) * 0.3;
    r += noise * (look.eyes ? 1.6 : 0.4);
    const narrow = z < -0.25 ? 1 - (-0.25 - z) * 0.42 : 1;
    pos.setXYZ(
      i,
      x * (8.3 * narrow + r * 0.7),
      y * (9.6 * narrow + r),
      z * (12.4 + open * (z < -0.5 ? 1.6 : 0)),
    );
    const c = skin.clone();
    if (look.eyes) {
      c.lerp(bruise, Math.min(0.75, Math.max(0, Math.sin(x * 7 + 1) * Math.sin(z * 6 + 2)) * 0.8));
      c.lerp(rot, Math.min(0.5, Math.max(0, Math.sin(x * 11 - z * 9)) * 0.45));
    }
    c.lerp(dark, Math.min(look.eyes ? 0.96 : 0.6, socket * (look.eyes ? 1.5 : 0.7)));
    c.lerp(
      dark,
      Math.min(0.55, pair(0.52, -0.46, 0.17, 0.2) * 0.6 + pair(0.3, -0.3, 0.05, 0.16) * 0.5),
    );
    c.lerp(open > 0.2 ? dark : gore, Math.min(0.98, mouth * 1.7));
    if (look.blood) {
      const run = bump(0, mouthAt - 0.3, 0.26, 0.24) * (0.6 + Math.sin(x * 40) * 0.5);
      c.lerp(gore, Math.max(0, Math.min(0.95, run)));
      c.lerp(gore, Math.max(0, Math.min(0.9, bump(0.3, 0.5, 0.07, 0.3) * 1.3)));
    }
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }),
  );
  mesh.castShadow = true;
  return mesh;
}
/** A head that looks along −y, a little upwards. About 26 mm high for size 1, neck at z = 0. */
export function head(to: THREE.Object3D, look: HeadLook, size: number): void {
  const g = new THREE.Group();
  const f = new THREE.Group();
  const hair = paint(look.hair, 0.7);
  const deep = paint(new THREE.Color(look.hair).multiplyScalar(0.55).getStyle(), 0.9);
  const tooth = paint("#c8b98a", 0.35);
  f.add(sculpt(look));
  if (look.eyes)
    for (const s of [-1, 1]) {
      ball(f, glow(look.eyes), 1.5, [s * 3, -7.2, 1.1]);
      ball(f, glow("#ffffff"), 0.8, [s * 3, -8, 1.3]);
    }
  if (look.jaw > 0.2)
    for (let k = 0; k < 9; k++) {
      const a = ((k - 4) / 4) * 1.15;
      const x = Math.sin(a) * 2.7;
      const y = -8.5 + (1 - Math.cos(a)) * 2.4;
      const l = 1.6 + ((k * 7) % 4) * 0.35;
      const up = put(f, new THREE.ConeGeometry(0.5, l, 5), tooth, [x, y, -4.6]);
      up.rotation.x = -Math.PI / 2;
      if (k % 4 === 1) continue;
      const low = put(f, new THREE.ConeGeometry(0.45, l, 5), tooth, [
        x * 0.85,
        y + 0.5,
        -6.2 - look.jaw * 3.6,
      ]);
      low.rotation.x = Math.PI / 2;
    }
  // Hair: wet strands from a parting, all the way round except over the face.
  ball(f, deep, 9.2, [0, 1.5, 3.2], [0.94, 1.02, 1.08]);
  const n = look.long ? 44 : 26;
  for (let k = 0; k < n; k++) {
    const a = -0.5 + (k / (n - 1)) * (Math.PI + 1);
    const wild = ((k * 37) % 11) / 11;
    const x = Math.cos(a);
    const y = Math.sin(a);
    const fall = look.long ? -15 - wild * 6 : -2 - wild * 5;
    limb(
      f,
      k % 3 ? hair : deep,
      [
        [x * 1.5, y * 1.5 - 1, 12.8],
        [x * 6.6, y * 7.4, 10],
        [x * (9 + wild), y * (10 + wild), 2],
        [x * (9.4 + wild * 2), y * (9.6 + wild * 2), fall],
      ],
      0.95,
      0.3,
    );
  }
  for (const [x, l] of [
    [-4.6, 13],
    [5, 11],
  ] as const)
    limb(
      f,
      hair,
      [
        [x * 0.5, -5, 12],
        [x, -9.4, 7],
        [x * 1.15, -10.6, 7 - l * 0.6],
        [x, -10.2, 7 - l],
      ],
      0.6,
      0.2,
    );
  f.rotation.x = -0.42;
  f.position.z = 13;
  put(g, new THREE.CylinderGeometry(4, 4.8, 9, 14), paint(look.skin, 0.7), [0, 1.5, 3]).rotation.x =
    Math.PI / 2;
  g.add(f);
  g.scale.setScalar(size);
  to.add(g);
}

/** A hand cut off at the wrist, standing on its stump with its fingers spread like claws. */
export function severedHand(to: THREE.Object3D, color: string, size: number): void {
  const g = new THREE.Group();
  const skin = paint(color, 0.6);
  const nail = paint("#5a4a3a", 0.4);
  const wet = paint("#8a0c0c", 0.2);
  put(g, new THREE.CylinderGeometry(4.6, 5.4, 9, 16), skin, [0, 0, 7]).rotation.x = Math.PI / 2;
  ball(g, wet, 6, [0, 0, 2.4], [1, 1, 0.35]);
  ball(g, paint("#e0d4b8"), 2, [0, 0, 3.2]);
  ball(g, skin, 7, [0, 0, 16], [1, 0.55, 1.05]);
  const fingers: [number, number, number][] = [
    [-5.4, 11, -0.42],
    [-1.9, 13.5, -0.12],
    [1.8, 12.8, 0.14],
    [5.2, 10, 0.42],
  ];
  for (const [x, l, lean] of fingers) {
    const p = (k: number, y: number): V3 => [x + lean * l * k, y, 21 + l * k * 0.92];
    limb(
      g,
      skin,
      [p(0, 0), p(0.5, 1.4), p(0.86, -2.6), [x + lean * l, -6.2, 21 + l * 0.82]],
      1.95,
      1.2,
    );
    ball(g, nail, 1.05, [x + lean * l, -7.2, 21 + l * 0.8], [0.9, 1.1, 0.6]);
  }
  limb(
    g,
    skin,
    [
      [-6, 0, 13],
      [-10.5, -2, 17],
      [-11.5, -6, 21],
    ],
    2.4,
    1.4,
  );
  for (const [x, z] of [
    [-2, 13],
    [3, 11],
  ] as const)
    ball(g, wet, 1.2, [x, -4.1, z], [0.8, 0.4, 2.6]);
  g.scale.setScalar(size);
  to.add(g);
}

/** A log cabin with a crooked porch; its windows are lit from inside. */
export function cabin(to: THREE.Object3D, color: string, w: number, l: number, h: number): void {
  const log = paint(color, 0.95);
  const dark = paint("#17110d", 0.95);
  const roof = paint("#3a3630", 0.9);
  const moss = paint("#4a5630", 1);
  const wall = h * 0.55;
  const rows = 6;
  for (let k = 0; k < rows; k++) {
    const z = (k + 0.5) * (wall / rows);
    const r = wall / rows / 2;
    const beam = (len: number, at: V3, along: "x" | "y") => {
      const m = put(
        to,
        new THREE.CylinderGeometry(r, r, len, 10),
        k % 2 ? log : paint(new THREE.Color(color).multiplyScalar(0.8).getStyle(), 0.95),
        at,
      );
      if (along === "x") m.rotation.z = Math.PI / 2;
    };
    beam(w, [0, -l * 0.18, z], "x");
    beam(l * 0.64, [-w * 0.47, l * 0.14, z], "y");
    beam(l * 0.64, [w * 0.47, l * 0.14, z], "y");
  }
  const light = glow("#ffb03a");
  for (const x of [-0.29, 0.3]) {
    box(to, dark, [w * 0.2, 3, wall * 0.46], [w * x, -l * 0.21, wall * 0.56]);
    box(to, light, [w * 0.16, 3.4, wall * 0.36], [w * x, -l * 0.215, wall * 0.56]);
    box(to, dark, [1.4, 4, wall * 0.38], [w * x, -l * 0.22, wall * 0.56]);
    box(to, dark, [w * 0.17, 4, 1.4], [w * x, -l * 0.22, wall * 0.56]);
    const board = box(to, log, [w * 0.24, 4.6, 2.6], [w * x, -l * 0.23, wall * 0.6]);
    board.rotation.y = x > 0 ? 0.32 : -0.22;
  }
  box(to, dark, [w * 0.17, 3.4, wall * 0.78], [0, -l * 0.21, wall * 0.4]);
  // Roof: planks, some missing, with moss.
  const slope = 0.62;
  for (const s of [-1, 1])
    for (let k = 0; k < 9; k++) {
      if (s < 0 && k === 6) continue;
      const m = box(
        to,
        k % 4 === 1 ? moss : roof,
        [w * 0.118, l * 0.66, 2.2],
        [(k - 4) * w * 0.124, l * 0.1 + s * l * 0.27, wall + h * 0.2 + ((k * 5) % 3) * 0.5],
      );
      m.rotation.x = -s * slope;
    }
  box(to, dark, [w * 0.12, w * 0.12, h * 0.42], [w * 0.3, l * 0.2, h * 0.82]);
  // Porch
  box(to, log, [w * 1.04, l * 0.34, 2.4], [0, -l * 0.36, 1.2]);
  for (const x of [-0.48, -0.16, 0.17, 0.48]) {
    const post = box(to, log, [3, 3, wall], [w * x, -l * 0.5, wall / 2]);
    post.rotation.y = x * 0.12;
  }
  const lid = box(to, roof, [w * 1.06, l * 0.36, 2], [0, -l * 0.36, wall + 3]);
  lid.rotation.x = 0.2;
}

/** A double-barrelled gun that lies along the table with its muzzle towards the player. */
export function shotgun(to: THREE.Object3D, color: string, w: number, l: number): void {
  const steel = paint("#5a6068", 0.3, 0.85);
  const wood = paint(color, 0.55);
  const dark = paint("#08080a", 0.9);
  const brass = paint("#c89a3a", 0.3, 0.7);
  const r = w * 0.235;
  for (const s of [-1, 1]) {
    put(to, new THREE.CylinderGeometry(r, r, l * 0.86, 28), steel, [s * r * 1.04, 0, r]);
    put(to, new THREE.CylinderGeometry(r * 0.78, r * 0.78, 1.2, 28), dark, [
      s * r * 1.04,
      -l * 0.43,
      r,
    ]);
    put(to, new THREE.TorusGeometry(r * 0.94, 1.1, 8, 28), steel, [
      s * r * 1.04,
      -l * 0.43,
      r,
    ]).rotation.x = Math.PI / 2;
    ball(to, brass, r * 0.3, [s * r * 1.04, l * 0.46, r * 1.8]);
  }
  box(to, steel, [r * 0.8, l * 0.86, 2.4], [0, 0, r * 1.9]);
  ball(to, brass, 1.6, [0, -l * 0.41, r * 2.25]);
  box(to, wood, [r * 3.6, l * 0.2, r * 1.2], [0, l * 0.36, r * 0.7]);
}

/** A dead tree with branches like fingers. */
export function bareTree(to: THREE.Object3D, color: string, w: number, h: number): void {
  const bark = paint(color, 1);
  limb(
    to,
    bark,
    [
      [0, 0, 0],
      [w * 0.05, 0, h * 0.3],
      [-w * 0.06, 0, h * 0.58],
      [w * 0.03, 0, h],
    ],
    w * 0.09,
    w * 0.02,
  );
  for (const [z, x, y, up] of [
    [0.34, 0.42, -0.1, 0.2],
    [0.46, -0.46, 0.1, 0.24],
    [0.58, 0.36, 0.2, 0.26],
    [0.66, -0.34, -0.2, 0.2],
    [0.8, 0.22, 0, 0.12],
  ] as const) {
    const p = (k: number, dz: number): V3 => [w * x * k, w * y * k, h * (z + dz)];
    limb(to, bark, [p(0, 0), p(0.5, up * 0.3), p(0.8, up * 0.8), p(1.1, up)], w * 0.045, w * 0.012);
    limb(to, bark, [p(0.5, up * 0.3), p(0.95, up * 0.32), p(1.25, up * 0.6)], w * 0.028, w * 0.01);
    limb(to, bark, [p(0.8, up * 0.8), p(0.75, up * 1.4)], w * 0.02, w * 0.008);
  }
}

/** A big saloon car from the seventies, with rust and one working headlight. */
export function oldCar(to: THREE.Object3D, color: string, w: number, l: number, h: number): void {
  const body = paint(color, 0.45, 0.25);
  const rust = paint("#6a3a1c", 0.95);
  const glass = paint("#141c22", 0.12, 0.3);
  const tyre = paint("#0e0e10", 0.9);
  const chrome = paint("#a8a8a0", 0.3, 0.8);
  box(to, body, [w, l, h * 0.42], [0, 0, h * 0.42]);
  box(to, body, [w * 0.84, l * 0.44, h * 0.34], [0, l * 0.06, h * 0.78]);
  box(to, glass, [w * 0.86, l * 0.36, h * 0.22], [0, l * 0.06, h * 0.76]);
  box(to, glass, [w * 0.74, l * 0.455, h * 0.22], [0, l * 0.06, h * 0.76]);
  box(to, rust, [w * 1.01, l * 0.3, h * 0.1], [0, -l * 0.2, h * 0.28]);
  for (const y of [-0.505, 0.505]) box(to, chrome, [w * 1.02, 2, h * 0.12], [0, l * y, h * 0.32]);
  for (const x of [-1, 1]) {
    ball(to, x < 0 ? glow("#fff0b0") : paint("#2a2a28"), w * 0.07, [
      x * w * 0.36,
      -l * 0.5,
      h * 0.5,
    ]);
    for (const y of [-0.3, 0.32]) {
      const t = put(to, new THREE.CylinderGeometry(h * 0.24, h * 0.24, 4, 18), tyre, [
        x * w * 0.47,
        l * y,
        h * 0.24,
      ]);
      t.rotation.z = Math.PI / 2;
    }
  }
}

/** A thick old book, open, with an eye in the middle of its pages. */
export function openBook(to: THREE.Object3D, color: string, w: number, l: number): void {
  const page = paint("#c8b48a", 0.9);
  const ink = paint("#3a0c0a", 0.7);
  box(to, paint(color, 0.8), [w, l, 3], [0, 0, 1.5]);
  for (const s of [-1, 1]) {
    const leaf = box(to, page, [w * 0.46, l * 0.9, 4], [s * w * 0.235, 0, 4.4]);
    leaf.rotation.y = s * 0.12;
    for (let k = 0; k < 6; k++) {
      const row = box(
        to,
        ink,
        [w * 0.32 - ((k * 3) % 5), 1.1, 0.6],
        [s * w * 0.24, (k - 2.5) * l * 0.13, 6.9],
      );
      row.rotation.y = s * 0.12;
    }
  }
}
