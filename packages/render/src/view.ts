import type { LampMode, Part, PartOf, SimSnapshot, TableData, TableLook } from "@bumpers/format";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { bullseyeTexture, glowTexture, labelTexture, lampOutline, playfieldTexture } from "./art";
import * as grim from "./grim";
import { mergeStatic, moving } from "./merge";
import { model } from "./model";

export type CameraMode = "player" | "top" | "low";

interface LampVisual {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  glow: THREE.Sprite;
  on: THREE.Color;
  off: THREE.Color;
  level: number;
}

/** Rows of rough stones, light enough to take the colour of the wall. */
function brickwork(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d");
  if (c) {
    c.fillStyle = "#2c2a30";
    c.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      for (let k = -1; k < 5; k++) {
        const x = k * 64 + (row % 2) * 32;
        const tone = 150 + ((row * 37 + k * 71 + 200) % 90);
        c.fillStyle = `rgb(${tone},${tone},${tone})`;
        c.fillRect(x + 2, row * 32 + 2, 60, 28);
        c.fillStyle = "rgba(255,255,255,0.25)";
        c.fillRect(x + 2, row * 32 + 2, 60, 4);
        c.fillStyle = "rgba(0,0,0,0.28)";
        c.fillRect(x + 2, row * 32 + 25, 60, 5);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

/**
 * Draws any table from its data. All geometry is built in table coordinates (millimetres, z up)
 * inside one group, which is then laid flat and scaled.
 */
export class TableView {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  private readonly scene = new THREE.Scene();
  private readonly root = new THREE.Group();
  /** Where new things are put: the table itself, or one of its decks. */
  private here: THREE.Object3D = this.root;
  private readonly decks = new Map<string, THREE.Group>();
  private readonly table: TableData;
  private readonly look: TableLook | undefined;
  private readonly pictures = new Map<string, THREE.Texture>();
  private readonly balls = new Map<number, THREE.Mesh>();
  private readonly ballGeometry: THREE.SphereGeometry;
  private readonly ballMaterial: THREE.MeshStandardMaterial;
  private readonly lamps = new Map<string, LampVisual>();
  private readonly modes = new Map<string, LampMode>();
  private readonly updaters: ((parts: Record<string, number>, time: number) => void)[] = [];
  private readonly glow = glowTexture();
  private readonly rings = new Map<string, THREE.Texture>();
  private readonly environment: THREE.Texture;
  private mode: CameraMode = "player";
  private shake = 0;
  reducedMotion = false;
  /** The picture behind the table; it has to be dimmed by hand. */
  private backdrop: THREE.MeshBasicMaterial | null = null;
  private lights = 1;
  private brightness = 1;
  private lastTime = 0;

  constructor(
    canvas: HTMLCanvasElement,
    table: TableData,
    { highQuality = true, look }: { highQuality?: boolean; look?: TableLook | undefined } = {},
  ) {
    this.look = look;
    this.table = look ? painted(table, look) : table;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio, highQuality ? 2 : 1.25));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = look?.light.exposure ?? 1.05;
    this.renderer.shadowMap.enabled = highQuality;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color("#07090c");
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = look?.light.ambient ?? 0.34;

    const { width, length } = table.playfield;
    this.root.rotation.x = -Math.PI / 2;
    this.root.scale.setScalar(0.01);
    this.root.position.set(-width / 200, 0, length / 200);
    this.scene.add(this.root);

    const key = new THREE.DirectionalLight(
      look?.light.key ?? "#fff2dd",
      look?.light.keyStrength ?? 1.55,
    );
    key.position.set(-3, 9, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    const cam = key.shadow.camera;
    cam.left = -5;
    cam.right = 5;
    cam.top = 7.5;
    cam.bottom = -7.5;
    this.scene.add(key, new THREE.HemisphereLight("#cfe0ff", "#2a2018", 0.35));

    this.ballGeometry = new THREE.SphereGeometry(table.ball.diameter / 2, 32, 20);
    this.ballMaterial = new THREE.MeshStandardMaterial({
      color: "#f4f6f8",
      metalness: 1,
      roughness: 0.08,
      envMapIntensity: 2.6,
    });
    this.buildCabinet();
    for (const part of this.table.parts) {
      this.stand("deck" in part ? part.deck : undefined);
      this.build(part);
    }
    this.stand(undefined);
    for (const plate of look?.plates ?? []) this.plastic(plate.points, plate.z);
    for (const lamp of this.table.lamps) {
      this.stand(lamp.deck);
      this.buildLamp(lamp);
    }
    this.stand(undefined);
    mergeStatic(this.root);
    this.resize();
  }

  // ---------------------------------------------------------------- building

  /** What is built next stands on this deck, or on the playfield. */
  private stand(deck: string | undefined): void {
    if (!deck) {
      this.here = this.root;
      return;
    }
    let group = this.decks.get(deck);
    if (!group) {
      const part = this.table.parts.find((p) => p.type === "deck" && p.id === deck);
      group = new THREE.Group();
      group.position.z = part?.type === "deck" ? part.z : 0;
      this.root.add(group);
      this.decks.set(deck, group);
    }
    this.here = group;
  }

  private material(color: string, metalness = 0, roughness = 0.55): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness });
  }
  /** The sculpted figure that this look has for a part, if any. */
  private sculpture(id: string | undefined, size: readonly [number, number, number]) {
    const look = this.look?.models?.[id ?? ""];
    return look ? model(look, size) : undefined;
  }
  /** A picture of the chosen look. Loaded once; it appears when it has arrived. */
  private picture(name: keyof TableLook["art"]): THREE.Texture | undefined {
    const url = this.look?.art[name];
    if (!url) return undefined;
    let texture = this.pictures.get(name);
    if (!texture) {
      texture = new THREE.TextureLoader().load(url);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      this.pictures.set(name, texture);
    }
    return texture;
  }
  /** Printed surface, partly lit from behind so the art stays bright. */
  private print(map: THREE.Texture, roughness: number, lit = 1): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      map,
      roughness,
      emissive: "#ffffff",
      emissiveMap: map,
      emissiveIntensity: (this.look?.light.art ?? 0) * lit,
    });
  }
  /** Flat plastic above the playfield, with a coloured edge and screws in its corners. */
  private plastic(points: readonly (readonly [number, number])[], z: number): void {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const body = this.material(this.look?.colors.edge ?? this.table.theme.accent, 0, 0.3);
    const plate = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: false }),
      body,
    );
    plate.position.z = z;
    this.add(plate);
    const art = this.picture("plastics");
    if (art) {
      const g = new THREE.ShapeGeometry(shape);
      const pos = g.getAttribute("position");
      const uv = g.getAttribute("uv") as THREE.BufferAttribute;
      const { width, length } = this.table.playfield;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / width, pos.getY(i) / length);
      const top = new THREE.Mesh(g, this.print(art, 0.16, 1.5));
      top.position.z = z + 2.6;
      this.add(top);
    }
    const cx = points.reduce((n, p) => n + p[0], 0) / points.length;
    const cy = points.reduce((n, p) => n + p[1], 0) / points.length;
    const steel = this.material("#e8edf2", 1, 0.25);
    for (const [x, y] of points) {
      const l = Math.hypot(cx - x, cy - y);
      if (l < 22) continue;
      const screw = this.cylinder(2.6, 2.2, steel, 2);
      screw.position.set(x + ((cx - x) / l) * 9, y + ((cy - y) / l) * 9, z + 2.6);
      this.add(screw);
    }
  }
  /** Soft light from a small bulb. */
  private bulb(x: number, y: number, z: number, size: number): void {
    if (!this.look) return;
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glow,
        color: this.look.colors.bulbs,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),
    );
    glow.position.set(x, y, z);
    glow.scale.setScalar(size);
    this.here.add(glow);
  }
  private add<T extends THREE.Object3D>(object: T, shadow = true): T {
    if (shadow) {
      object.traverse((o) => {
        o.castShadow = true;
        o.receiveShadow = true;
      });
    }
    this.here.add(object);
    return object;
  }
  /** Upright cylinder standing on the playfield. */
  private cylinder(r: number, h: number, material: THREE.Material, r2 = r): THREE.Mesh {
    const g = new THREE.CylinderGeometry(r2, r, h, 28);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, h / 2);
    return new THREE.Mesh(g, material);
  }
  private bar(
    a: readonly [number, number],
    b: readonly [number, number],
    radius: number,
    height: number,
    material: THREE.Material,
  ): THREE.Mesh {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const g = new THREE.BoxGeometry(l + radius, radius * 2, height);
    g.translate(l / 2, 0, height / 2);
    const m = new THREE.Mesh(g, material);
    m.position.set(a[0], a[1], 0);
    m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return m;
  }
  private wallMaterial(material: string): THREE.MeshStandardMaterial {
    const t = this.table.theme;
    if (material === "rubber") return this.material(t.rubber, 0, 0.8);
    if (material === "wood") return this.material(this.look?.colors.wood ?? "#6b4a30", 0, 0.6);
    if (material === "plastic") return this.material(t.accent, 0, 0.35);
    return this.material(t.wall, 0.85, 0.3);
  }

  /** The playfield, with a window above every lower playfield. */
  private floorShape(width: number, length: number): THREE.BufferGeometry {
    const shape = new THREE.Shape([
      new THREE.Vector2(0, 0),
      new THREE.Vector2(width, 0),
      new THREE.Vector2(width, length),
      new THREE.Vector2(0, length),
    ]);
    for (const part of this.table.parts) {
      if (part.type !== "deck" || part.z >= 0) continue;
      shape.holes.push(new THREE.Path(part.outline.map(([x, y]) => new THREE.Vector2(x, y))));
    }
    const g = new THREE.ShapeGeometry(shape);
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / width, uv.getY(i) / length);
    return g;
  }

  /** A room below the playfield, seen through a window. */
  private cellar(part: PartOf<"deck">): void {
    const points = part.outline.map(([x, y]) => new THREE.Vector2(x, y));
    const shape = new THREE.Shape(points);
    if (this.look?.art.plastics) this.plastic(part.outline, part.z - 2.6);
    else {
      const plate = new THREE.Mesh(
        new THREE.ShapeGeometry(shape),
        this.material(part.color ?? "#2f5a78", 0, 0.5),
      );
      plate.position.z = part.z;
      plate.receiveShadow = true;
      this.add(plate);
    }
    const wall = this.material("#8d99a6", 0.5, 0.45);
    for (let i = 0; i < part.outline.length; i++) {
      const a = part.outline[i] as [number, number];
      const b = part.outline[(i + 1) % part.outline.length] as [number, number];
      const m = this.bar(a, b, 1.5, -part.z, wall);
      m.position.z = part.z;
      this.add(m);
      this.add(this.bar(a, b, 2.4, 2, this.material(this.table.theme.accent, 0.4, 0.4)));
    }
    const glass = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshStandardMaterial({
        color: "#dff4ff",
        transparent: true,
        opacity: 0.07,
        roughness: 0.05,
        metalness: 0.2,
        depthWrite: false,
      }),
    );
    glass.position.z = -0.4;
    this.add(moving(glass));
  }

  /** A launcher that swings: a cannon on a rail, or a magnet with a mark on it. */
  private aimer(part: PartOf<"kicker">): void {
    const aim = part.aim;
    if (!aim) return;
    const color = this.look?.parts?.[part.id] ?? part.color ?? this.table.theme.accent;
    const steel = this.material("#aab4bc", 0.9, 0.3);
    const turn = new THREE.Group();
    turn.position.set(part.pos[0], part.pos[1], 0);
    if (aim.look === "disc") {
      turn.add(this.cylinder(22, 1, steel));
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(22, 2, 8, 40),
        this.material(color, 0.2, 0.4),
      );
      ring.position.z = 1;
      const mark = this.bar([12, 0], [27, 0], 3, 2.4, new THREE.MeshBasicMaterial({ color }));
      turn.add(ring, mark);
    } else {
      const dark = this.material("#3a4048", 0.7, 0.4);
      for (const side of [-1, 1]) {
        turn.add(this.bar([-34, side * 21], [48, side * 21], 3, 9, steel));
        const wheel = this.cylinder(11, 5, dark);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(-14, side * 21, 13);
        turn.add(wheel);
      }
      const barrel = new THREE.Group();
      const tube = new THREE.CylinderGeometry(17, 15, 74, 24, 1, true);
      const outer = this.material(color, 0.25, 0.45);
      outer.side = THREE.DoubleSide;
      const pipe = new THREE.Mesh(tube, outer);
      pipe.rotation.z = -Math.PI / 2;
      barrel.add(pipe);
      for (const x of [-30, 0, 34]) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(17, 2, 8, 30), dark);
        hoop.rotation.y = Math.PI / 2;
        hoop.position.x = x;
        barrel.add(hoop);
      }
      barrel.position.set(4, 0, 24);
      barrel.rotation.y = -0.3;
      turn.add(barrel);
    }
    this.add(moving(turn));
    this.updaters.push((s) => {
      turn.rotation.z = ((s[`${part.id}.aim`] ?? aim.from) * Math.PI) / 180;
    });
  }

  private buildCabinet(): void {
    const { width, length } = this.table.playfield;
    const art = this.picture("playfield");
    const floor = new THREE.Mesh(
      this.floorShape(width, length),
      art
        ? this.print(art, 0.24)
        : new THREE.MeshStandardMaterial({
            map: playfieldTexture(this.table),
            roughness: 0.32,
            metalness: 0,
            envMapIntensity: 0.7,
          }),
    );
    floor.receiveShadow = true;
    this.here.add(floor);
    const side = this.material(this.table.theme.cabinet, 0.35, 0.5);
    side.color.multiplyScalar(0.6);
    const box = (x: number, y: number, w: number, l: number, h: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, h + 40), side);
      m.position.set(x, y, h / 2 - 20);
      this.add(m);
    };
    box(-8, length / 2, 16, length + 32, 80);
    box(width + 8, length / 2, 16, length + 32, 80);
    const back = this.picture("back");
    box(width / 2, length + 8, width, 16, back ? 30 : 130);
    box(width / 2, -8, width, 16, 36);
    if (back) {
      const h = (width + 32) * 0.56;
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(width + 32, h),
        new THREE.MeshBasicMaterial({ map: back, toneMapped: false }),
      );
      this.backdrop = panel.material;
      panel.rotation.x = Math.PI / 2;
      panel.position.set(width / 2, length + 16, 30 + h / 2);
      this.here.add(panel);
      const frame = this.material(this.table.theme.cabinet, 0.35, 0.4);
      for (const [x, z, w, tall] of [
        [width / 2, 30 + h + 5, width + 52, 10],
        [-21, 30 + h / 2, 10, h],
        [width + 21, 30 + h / 2, 10, h],
      ] as const) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 14, tall), frame);
        m.position.set(x, length + 14, z);
        this.here.add(m);
      }
    }
    const inside = this.picture("side");
    if (inside) {
      for (const right of [false, true]) {
        const g = new THREE.PlaneGeometry(length, 78);
        const m = new THREE.Mesh(g, this.print(inside, 0.2, 1.2));
        m.quaternion.setFromRotationMatrix(
          new THREE.Matrix4().makeBasis(
            new THREE.Vector3(0, right ? -1 : 1, 0),
            new THREE.Vector3(0, 0, 1),
            new THREE.Vector3(right ? -1 : 1, 0, 0),
          ),
        );
        m.position.set(right ? width - 0.6 : 0.6, length / 2, 41);
        this.here.add(m);
      }
    }
    const drain = this.table.parts.find((p) => p.type === "drain");
    const top = drain?.type === "drain" ? drain.y - 6 : 40;
    const apronArt = this.picture("apron");
    const g = new THREE.BoxGeometry(this.table.playfield.apron, top, 34);
    const plain = this.material(apronArt ? this.table.theme.cabinet : "#14171b", 0.2, 0.5);
    const apron = new THREE.Mesh(g, [
      plain,
      plain,
      plain,
      plain,
      apronArt ? this.print(apronArt, 0.3, 1.2) : plain,
      plain,
    ]);
    apron.position.set(this.table.playfield.apron / 2, top / 2, 17);
    this.add(apron);
  }

  private build(part: Part): void {
    const theme = this.table.theme;
    switch (part.type) {
      case "wall": {
        if (part.hidden) return;
        const m = this.wallMaterial(part.material);
        const n = part.path.length;
        for (let i = 0; i < (part.closed ? n : n - 1); i++) {
          const a = part.path[i];
          const b = part.path[(i + 1) % n];
          if (a && b) this.add(this.bar(a, b, part.radius, part.height, m));
        }
        return;
      }
      case "arc": {
        const shape = new THREE.Shape();
        const from = (part.from * Math.PI) / 180;
        const to = (part.to * Math.PI) / 180;
        shape.absarc(0, 0, part.arcRadius + part.radius, from, to, false);
        shape.absarc(0, 0, part.arcRadius - part.radius, to, from, true);
        const g = new THREE.ExtrudeGeometry(shape, {
          depth: part.height,
          bevelEnabled: false,
          curveSegments: 64,
        });
        const m = new THREE.Mesh(g, this.wallMaterial(part.material));
        m.position.set(part.center[0], part.center[1], 0);
        this.add(m);
        return;
      }
      case "post": {
        const m = this.cylinder(part.radius, part.height, this.wallMaterial(part.material));
        m.position.set(part.pos[0], part.pos[1], 0);
        this.add(m);
        return;
      }
      case "flipper":
        this.buildFlipper(part);
        return;
      case "popBumper":
        this.buildBumper(part);
        return;
      case "slingshot": {
        this.plastic([part.a, part.b, part.c], 34);
        for (const p of [part.a, part.b, part.c]) this.bulb(p[0], p[1], 20, 74);
        const rubber = this.wallMaterial("rubber");
        for (const p of [part.a, part.b, part.c]) {
          const post = this.cylinder(5, 34, rubber);
          post.position.set(p[0], p[1], 0);
          this.add(post);
        }
        for (const [a, b] of [
          [part.b, part.c],
          [part.c, part.a],
        ] as const) {
          const m = this.bar(a, b, 3, 8, rubber);
          m.position.z = 12;
          this.add(m);
        }
        const face = this.bar(part.a, part.b, 3.5, 8, rubber);
        face.position.z = 12;
        this.add(moving(face));
        const angle = face.rotation.z + Math.PI / 2;
        const inside = Math.sign(
          Math.cos(angle) * (part.c[0] - part.a[0]) + Math.sin(angle) * (part.c[1] - part.a[1]),
        );
        const home = face.position.clone();
        this.updaters.push((s) => {
          const k = -inside * 7 * (s[part.id] ?? 0);
          face.position.set(home.x + Math.cos(angle) * k, home.y + Math.sin(angle) * k, home.z);
        });
        return;
      }
      case "target":
      case "dropTarget": {
        const m = this.bar(part.a, part.b, 3, 30, this.material(part.color ?? "#ffffff", 0, 0.3));
        this.bullseye(m, part.a, part.b, part.color);
        this.add(moving(m));
        this.updaters.push((s) => {
          const v = s[part.id] ?? 0;
          m.position.z = -32 * (part.type === "dropTarget" ? v : (s[`${part.id}.down`] ?? 0));
          m.scale.z = part.type === "target" ? 1 - 0.08 * v : 1;
        });
        return;
      }
      case "targetBank": {
        if (part.look !== "bank") {
          this.motorTarget(part);
          return;
        }
        const group = new THREE.Group();
        const n = part.switches.length;
        const at = (f: number): [number, number] => [
          part.a[0] + (part.b[0] - part.a[0]) * f,
          part.a[1] + (part.b[1] - part.a[1]) * f,
        ];
        for (let i = 0; i < n; i++) {
          const m = this.material(part.color ?? "#ffffff", 0, 0.3);
          const a = at((i + 0.06) / n);
          const b = at((i + 0.88) / n);
          const face = this.bar(a, b, 3, 31, m);
          this.bullseye(face, a, b, part.color);
          group.add(face);
        }
        this.add(moving(group));
        this.updaters.push((s) => {
          group.position.z = -34 * (s[part.id] ?? 0);
        });
        return;
      }
      case "rollover": {
        if (part.hidden) return;
        const m = this.bar(
          [part.pos[0], part.pos[1] - 12],
          [part.pos[0], part.pos[1] + 12],
          0.9,
          2.4,
          this.material("#dfe5ea", 1, 0.25),
        );
        this.add(m);
        return;
      }
      case "gate": {
        if (part.look === "log") {
          // A mossy trunk that swings up out of the way.
          const l = Math.hypot(part.b[0] - part.a[0], part.b[1] - part.a[1]);
          const log = this.cylinder(7, l, this.material("#7a5230", 0, 0.9));
          log.rotation.y = Math.PI / 2;
          const holder = new THREE.Group();
          holder.add(log);
          for (let k = 0; k < 3; k++) {
            const moss = this.cylinder(7.6, 7, this.material("#6a9a3a", 0, 1));
            moss.rotation.y = Math.PI / 2;
            moss.position.x = l * (0.15 + k * 0.32);
            holder.add(moss);
          }
          holder.position.set(part.a[0], part.a[1], 12);
          const turn = Math.atan2(part.b[1] - part.a[1], part.b[0] - part.a[0]);
          this.add(moving(holder));
          this.updaters.push((s) => {
            holder.rotation.set(0, 0, turn);
            holder.rotateY(-1.2 * (s[part.id] ?? 0));
          });
          return;
        }
        const m = this.bar(part.a, part.b, 0.9, 22, this.material("#e6ebef", 1, 0.25));
        m.material = new THREE.MeshStandardMaterial({
          color: "#e6ebef",
          metalness: 1,
          roughness: 0.3,
          transparent: true,
          opacity: 0.45,
        });
        this.add(moving(m), false);
        this.updaters.push((s) => {
          m.position.z = 30 * (s[part.id] ?? 0);
        });
        return;
      }
      case "spinner": {
        const l = Math.hypot(part.b[0] - part.a[0], part.b[1] - part.a[1]);
        const color = this.look?.parts?.[part.id] ?? part.color ?? theme.accent;
        const m = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(
          new THREE.BoxGeometry(l - 6, 1.5, 24),
          this.material(color, 0.3, 0.4),
        );
        const holder = new THREE.Group();
        if (part.raised) {
          // A big round cap on two rods, which comes down when it is time to spin it.
          const cap = new THREE.Shape();
          for (let k = 0; k <= 72; k++) {
            const a = (k / 72) * Math.PI * 2;
            const r = k % 4 < 2 ? 20 : 18;
            cap[k ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
          }
          const g = new THREE.ExtrudeGeometry(cap, { depth: 4, bevelEnabled: false });
          g.rotateX(Math.PI / 2);
          m.geometry.dispose();
          m.geometry = g;
          const white = this.material("#f6f2e6", 0, 0.5);
          for (const y of [-2.4, 2.4 - 4]) {
            const label = this.cylinder(12, 1, white);
            label.rotation.x = Math.PI / 2;
            label.position.set(0, y + (y < 0 ? -1 : 4), 0);
            m.add(label);
          }
          for (const side of [-1, 1]) {
            const rod = this.cylinder(1.6, 52, this.material("#c8d0d4", 0.9, 0.3));
            rod.position.set(side * 23, 0, 0);
            holder.add(rod);
          }
        }
        holder.position.set((part.a[0] + part.b[0]) / 2, (part.a[1] + part.b[1]) / 2, 32);
        holder.rotation.z = Math.atan2(part.b[1] - part.a[1], part.b[0] - part.a[0]);
        holder.add(m);
        this.add(moving(holder));
        this.updaters.push((s) => {
          m.rotation.x = (s[part.id] ?? 0) * Math.PI;
          holder.position.z = 32 + 52 * (s[`${part.id}.up`] ?? 0);
        });
        return;
      }
      case "deck":
        this.buildDeck(part);
        return;
      case "ramp":
        this.buildRamp(part);
        return;
      case "roamer":
        if (part.look === "hand") this.wallHand(part);
        else if (part.look === "model") this.traveller(part);
        else this.mole(part);
        return;
      case "reel": {
        const color = this.look?.parts?.[part.id] ?? part.color ?? theme.accent;
        const disc = new THREE.Group();
        const steel = this.material("#c8d0d4", 0.9, 0.3);
        disc.add(this.cylinder(part.radius, 4, this.material(color, 0.1, 0.4)));
        for (let k = 0; k < 4; k++) {
          const coil = new THREE.Mesh(
            new THREE.TorusGeometry(part.radius * (0.42 + k * 0.15), 3, 8, 40),
            this.material(k % 2 ? "#3f9a4c" : "#57b862", 0, 0.5),
          );
          coil.position.z = 8;
          disc.add(coil);
        }
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const r = part.radius - 2;
          const spoke = this.bar([0, 0], [Math.cos(a) * r, Math.sin(a) * r], 1.6, 3, steel);
          spoke.position.z += 12;
          disc.add(spoke);
        }
        const hub = this.cylinder(6, 20, steel);
        disc.add(hub);
        const knob = this.cylinder(3, 12, this.material("#e0483c", 0.1, 0.4));
        knob.position.set(part.radius * 0.7, 0, 14);
        disc.add(knob);
        disc.position.set(part.pos[0], part.pos[1], 6);
        this.add(moving(disc));
        this.updaters.push((s) => {
          disc.rotation.z = -(s[part.id] ?? 0) * Math.PI * 2;
        });
        return;
      }
      case "captiveBall": {
        const [dx, dy] = part.direction;
        const l = Math.hypot(dx, dy) || 1;
        const m = new THREE.Mesh(this.ballGeometry, this.ballMaterial);
        this.add(moving(m));
        this.updaters.push((s) => {
          const out = (s[part.id] ?? 0) * part.travel;
          m.position.set(part.pos[0] + (dx / l) * out, part.pos[1] + (dy / l) * out, 13.5);
        });
        return;
      }
      case "kicker": {
        if (part.look === "shield") {
          this.shield(part);
          return;
        }
        if (part.aim) {
          this.aimer(part);
          return;
        }
        if (!part.onPlayfield) {
          this.lockedBalls(part);
          return;
        }
        if (part.look !== "magnet") return;
        const steel = this.material("#aab4bc", 1, 0.3);
        const disc = this.cylinder(17, 1.2, steel);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(17, 1.6, 8, 36),
          this.material(theme.accent, 0.3, 0.4),
        );
        disc.position.set(part.pos[0], part.pos[1], 0.2);
        ring.position.set(part.pos[0], part.pos[1], 1);
        this.add(disc);
        this.add(ring);
        return;
      }
      case "plunger": {
        const rod = this.cylinder(7, 26, this.material("#d9dee3", 1, 0.2));
        rod.rotation.x = -Math.PI / 2;
        rod.position.set(part.pos[0], part.pos[1] - 42, 14);
        this.add(moving(rod));
        this.updaters.push((s) => {
          rod.position.y = part.pos[1] - 42 - 22 * (s[part.id] ?? 0);
        });
        return;
      }
      case "decor":
        this.buildDecor(part);
        return;
      default:
        return;
    }
  }

  /** Locked balls lie in sight on top of whatever stands there. */
  private lockedBalls(part: PartOf<"kicker">): void {
    const pot = this.table.parts.find(
      (p) =>
        p.type === "decor" &&
        Math.hypot(p.pos[0] - part.pos[0], p.pos[1] - part.pos[1]) < p.size[0] / 2,
    );
    const top = pot?.type === "decor" ? pot.pos[2] + pot.size[2] * 0.86 : 40;
    const at = pot?.type === "decor" ? pot.pos : part.pos;
    [-1, 1].forEach((side, i) => {
      const ball = new THREE.Mesh(this.ballGeometry, this.ballMaterial);
      ball.scale.setScalar(0.72);
      this.add(moving(ball));
      this.updaters.push((s, time) => {
        ball.visible = (s[`${part.id}.balls`] ?? 0) > i;
        const bob = Math.sin(time * 1.7 + i * 2);
        ball.position.set(at[0] + side * 9, at[1] - 4 + i * 5, top + 3 + bob * 1.2);
      });
    });
  }
  /** Small helper for figures: a rounded lump. */
  private lump(
    group: THREE.Object3D,
    material: THREE.Material,
    r: number,
    at: readonly [number, number, number],
    stretch: readonly [number, number, number] = [1, 1, 1],
  ): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
    m.position.set(...at);
    m.scale.set(...stretch);
    m.castShadow = true;
    group.add(m);
    return m;
  }
  private block(
    group: THREE.Object3D,
    material: THREE.Material,
    size: readonly [number, number, number],
    at: readonly [number, number, number],
  ): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    m.position.set(...at);
    m.castShadow = true;
    group.add(m);
    return m;
  }
  /** Eyes that look at the player. */
  private eyes(group: THREE.Object3D, r: number, gap: number, y: number, z: number): void {
    const white = this.material("#ffffff", 0, 0.25);
    const black = this.material("#17121a", 0, 0.2);
    for (const side of [-1, 1]) {
      this.lump(group, white, r, [side * gap, y, z]);
      this.lump(group, black, r * 0.52, [side * gap * 0.94, y - r * 0.66, z + r * 0.05]);
    }
  }

  /** A garden shed: boards, a pitched roof and a door with a heart. */
  private shed(
    group: THREE.Group,
    boards: THREE.MeshStandardMaterial,
    w: number,
    l: number,
    h: number,
  ): void {
    const trim = this.material("#fff4dc", 0, 0.5);
    const roof = this.material(this.look?.colors.wood ?? "#7a4a2c", 0, 0.7);
    const wall = h * 0.62;
    this.block(group, boards, [w, l, wall], [0, 0, wall / 2]);
    for (let i = 0; i < 8; i++) {
      this.block(group, trim, [0.8, 0.8, wall], [-w / 2 + ((i + 0.5) * w) / 8, -l / 2, wall / 2]);
    }
    for (const x of [-w / 2, w / 2]) {
      this.block(group, trim, [3, 3, wall], [x, -l / 2, wall / 2]);
    }
    // The gable, and two halves of the roof.
    const gable = new THREE.Shape();
    gable.moveTo(-w / 2, 0);
    gable.lineTo(w / 2, 0);
    gable.lineTo(0, h * 0.36);
    gable.closePath();
    const g = new THREE.ExtrudeGeometry(gable, { depth: l, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    const top = new THREE.Mesh(g, boards);
    top.position.set(0, l / 2, wall);
    group.add(top);
    const slope = Math.atan2(h * 0.36, w / 2);
    const long = Math.hypot(h * 0.36, w / 2) + 6;
    for (const side of [-1, 1]) {
      const half = this.block(
        group,
        roof,
        [long, l + 8, 3],
        [(side * w) / 4 + side * 1.4, 0, wall + h * 0.18 + 1],
      );
      half.rotation.y = side * slope;
    }
    const door = this.block(
      group,
      trim,
      [w * 0.34, 1.6, wall * 0.74],
      [0, -l / 2 - 1, wall * 0.37],
    );
    door.castShadow = false;
    this.block(group, roof, [w * 0.27, 1.6, wall * 0.66], [0, -l / 2 - 2, wall * 0.36]);
    this.lump(group, this.material("#ffd24a", 0.6, 0.3), 1.6, [
      w * 0.09,
      -l / 2 - 3.2,
      wall * 0.36,
    ]);
  }
  /** A roof with four sloping sides, as a pyramid that has lost its top. */
  private roof(
    group: THREE.Object3D,
    material: THREE.Material,
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    top = 0.12,
  ): THREE.Mesh {
    const g = new THREE.CylinderGeometry(top * Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1);
    g.rotateY(Math.PI / 4);
    g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, material);
    m.scale.set(...size);
    m.position.set(at[0], at[1], at[2] + size[2] / 2);
    m.castShadow = true;
    group.add(m);
    return m;
  }
  /** A crooked old house that stands over the garage on the left and the stairs in the middle. */
  private mansion(
    group: THREE.Group,
    boards: THREE.MeshStandardMaterial,
    w: number,
    l: number,
    h: number,
  ): void {
    const tiles = this.material(
      `#${boards.color.clone().multiplyScalar(0.3).getHexString()}`,
      0.1,
      0.7,
    );
    const trim = this.material("#c9c2e0", 0, 0.6);
    const dark = this.material("#14101f", 0, 0.9);
    const glow = new THREE.MeshBasicMaterial({ color: "#ffb84a" });
    const front = -l / 2;
    const pane = (to: THREE.Object3D, x: number, y: number, z: number, a: number, b: number) => {
      this.block(to, trim, [a + 3, 1, b + 3], [x, y - 0.4, z]);
      const glass = this.block(to, glow, [a, 1, b], [x, y - 1.1, z]);
      glass.castShadow = false;
      this.block(to, trim, [1, 1, b], [x, y - 1.8, z]);
      this.block(to, trim, [a, 1, 1], [x, y - 1.8, z]);
    };
    /** One part of the house, leaning a little, with boards, a roof and windows. */
    const wing = (
      x: number,
      wide: number,
      deep: number,
      from: number,
      to: number,
      lean: number,
      steep: number,
    ) => {
      const part = new THREE.Group();
      part.position.set(x, 0, from);
      part.rotation.y = lean;
      const y = front + (l - deep) + deep / 2;
      const tall = to - from;
      this.block(part, boards, [wide, deep, tall], [0, y, tall / 2]);
      for (let k = 1; k < tall / 9; k++) {
        this.block(part, dark, [wide + 0.6, 0.8, 0.7], [0, y - deep / 2, k * 9]);
      }
      this.roof(part, tiles, [wide + 11, deep + 11, steep], [0, y, tall]);
      group.add(part);
      return { part, front: y - deep / 2, tall };
    };
    // Left: over the garage, with a dark opening underneath.
    const left = wing(-w * 0.31, w * 0.36, l * 0.92, 36, h * 0.66, -0.035, h * 0.3);
    pane(left.part, -w * 0.08, left.front, left.tall * 0.4, 9, 13);
    pane(left.part, w * 0.08, left.front, left.tall * 0.4, 9, 13);
    pane(left.part, 0, left.front, left.tall * 0.86, 8, 9);
    for (const x of [-w * 0.48, -w * 0.14]) {
      this.block(group, boards, [4, l * 0.8, 36], [x, l * 0.06, 18]);
    }
    // Middle: a tower on two posts, so that the ball can run up the stairs below it.
    const mid = wing(w * 0.06, w * 0.34, l * 0.72, 56, h * 0.82, 0.02, h * 0.18);
    pane(mid.part, 0, mid.front, mid.tall * 0.55, 13, 20);
    const porch = this.roof(group, tiles, [w * 0.44, 26, 14], [w * 0.06, mid.front - 9, 52], 0.3);
    porch.castShadow = true;
    for (const side of [-1, 1]) {
      const post = this.cylinder(1.9, 52, trim);
      post.position.set(w * 0.06 + side * w * 0.19, mid.front - 18, 0);
      group.add(post);
    }
    // A round window in the tower, and a bat on the weather vane.
    this.lump(group, trim, 9, [w * 0.06, mid.front + 4, h * 0.9], [1, 0.35, 1]).castShadow = false;
    this.lump(group, glow, 6.6, [w * 0.06, mid.front + 2, h * 0.9], [1, 0.35, 1]).castShadow =
      false;
    this.block(group, dark, [13, 1, 1], [w * 0.06, mid.front - 1, h * 0.9]);
    this.block(group, dark, [1, 1, 13], [w * 0.06, mid.front - 1, h * 0.9]);
    const mast = this.cylinder(0.8, 26, dark);
    mast.position.set(w * 0.06, mid.front + 26, h);
    group.add(mast);
    for (const side of [-1, 1]) {
      const wingOfBat = this.block(
        group,
        dark,
        [11, 1, 6],
        [w * 0.06 + side * 6, mid.front + 26, h + 24],
      );
      wingOfBat.rotation.y = side * 0.4;
    }
    // Right: lower, over the way to the cellar.
    const right = wing(w * 0.36, w * 0.28, l * 0.62, 40, h * 0.6, 0.05, h * 0.24);
    pane(right.part, -6, right.front, right.tall * 0.62, 9, 12);
    pane(right.part, 8, right.front, right.tall * 0.62, 9, 12);
    for (const [x, y, tall] of [
      [-w * 0.36, l * 0.2, h * 0.96],
      [w * 0.4, l * 0.26, h * 0.86],
    ] as const) {
      this.block(group, this.material("#8a4a4a", 0, 0.8), [10, 10, h * 0.3], [x, y, tall]);
      this.block(group, trim, [13, 13, 3], [x, y, tall + h * 0.15]);
    }
  }
  /** A small tomb with an open front, where something is waiting. */
  private crypt(
    group: THREE.Group,
    stone: THREE.MeshStandardMaterial,
    w: number,
    l: number,
    h: number,
  ): void {
    const tiles = this.material(
      `#${stone.color.clone().multiplyScalar(0.3).getHexString()}`,
      0.1,
      0.7,
    );
    const pale = this.material("#d8d2ea", 0, 0.6);
    const green = new THREE.MeshBasicMaterial({ color: "#3fae5a" });
    for (const side of [-1, 1]) {
      this.block(group, stone, [6, l, h * 0.62], [side * (w / 2 - 3), 0, h * 0.31]);
      this.block(group, pale, [9, 9, 5], [side * (w / 2 - 3), -l / 2, h * 0.64]);
      this.lump(group, pale, 5, [side * (w / 2 - 3), -l / 2, h * 0.75]);
    }
    const back = this.block(group, green, [w - 10, 2, h * 0.6], [0, l / 2 - 2, h * 0.3]);
    back.castShadow = false;
    this.block(group, stone, [w + 4, 8, h * 0.16], [0, -l / 2, h * 0.68]);
    // The gable with a round window.
    const gable = new THREE.Shape();
    gable.moveTo(-w / 2 - 3, 0);
    gable.lineTo(w / 2 + 3, 0);
    gable.lineTo(0, h * 0.42);
    gable.closePath();
    const g = new THREE.ExtrudeGeometry(gable, { depth: l, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    const top = new THREE.Mesh(g, stone);
    top.position.set(0, l / 2, h * 0.74);
    top.castShadow = true;
    group.add(top);
    const rise = h * 0.42;
    const half = w / 2 + 3;
    for (const side of [-1, 1]) {
      const slab = this.block(
        group,
        tiles,
        [Math.hypot(rise, half) + 6, l + 6, 3],
        [(side * half) / 2 + side, 0, h * 0.74 + rise / 2 + 1.4],
      );
      slab.rotation.y = side * Math.atan2(rise, half);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(h * 0.1, 1.6, 8, 22), pale);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -l / 2 - 1.5, h * 0.88);
    group.add(ring);
    // Its tenant: a skull with a nightcap.
    this.lump(group, pale, 12, [0, l * 0.06, 20], [1, 0.95, 1.05]);
    this.block(group, pale, [13, 11, 9], [0, l * 0.04, 8]);
    for (const side of [-1, 1]) {
      this.lump(group, this.material("#1a1024", 0, 0.8), 3.6, [side * 4.6, l * 0.06 - 10, 21]);
      this.lump(group, new THREE.MeshBasicMaterial({ color: "#c8f04a" }), 1.5, [
        side * 4.6,
        l * 0.06 - 13.2,
        21,
      ]);
    }
    const cap = this.roof(group, this.material("#c0405a", 0, 0.8), [20, 20, 17], [0, l * 0.09, 29]);
    cap.rotation.y = 0.25;
  }
  /** An old chest on the ramp. The lid is up while its lamp is lit. */
  private chest(
    group: THREE.Group,
    wood: THREE.MeshStandardMaterial,
    w: number,
    l: number,
    h: number,
    lamp: string | undefined,
  ): void {
    const iron = this.material("#4a4658", 0.6, 0.4);
    const gold = this.material("#f0c04a", 0.7, 0.3);
    const box = h * 0.66;
    this.block(group, wood, [w, l, box], [0, 0, box / 2]);
    for (const y of [-l * 0.4, 0, l * 0.4]) {
      this.block(group, iron, [w + 1.6, 5, box + 1], [0, y, box / 2]);
    }
    this.block(group, gold, [2.4, 9, 10], [w / 2 + 1, 0, box * 0.8]);
    const lid = new THREE.Group();
    lid.position.set(-w / 2, 0, box);
    const g = new THREE.CylinderGeometry(w / 2, w / 2, l, 18, 1, false, 0, Math.PI);
    const dome = new THREE.Mesh(g, wood);
    dome.rotation.z = 0;
    dome.rotation.y = -Math.PI / 2;
    dome.position.set(w / 2, 0, 0);
    dome.scale.set(1, 1, 1);
    lid.add(dome);
    for (const y of [-l * 0.4, 0, l * 0.4]) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(w / 2 + 0.8, w / 2 + 0.8, 5, 18, 1, false, 0, Math.PI),
        iron,
      );
      band.rotation.y = -Math.PI / 2;
      band.position.set(w / 2, y, 0);
      lid.add(band);
    }
    group.add(moving(lid));
    let open = 0;
    this.updaters.push(() => {
      const goal = lamp && (this.modes.get(lamp) ?? "off") !== "off" ? 1 : 0;
      open += (goal - open) * 0.08;
      lid.rotation.y = -open * 1.15;
    });
  }
  /** A round bar between two points. */
  private rod(
    group: THREE.Object3D,
    material: THREE.Material,
    r: number,
    a: [number, number, number],
    b: [number, number, number],
  ): void {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, from.distanceTo(to), 10), material);
    m.position.copy(from).lerp(to, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    m.castShadow = true;
    group.add(m);
  }

  /** A big sleepy badger, sitting up, with paws that ask to be tickled. */
  private badger(group: THREE.Group, fur: THREE.MeshStandardMaterial, h: number): void {
    const f = new THREE.Group();
    const white = this.material("#f4f0e6", 0, 0.9);
    const black = this.material("#26242a", 0, 0.9);
    const pink = this.material("#e89a9a", 0, 0.7);
    this.lump(f, fur, 24, [0, 2, 26], [1.1, 0.95, 1.15]);
    this.lump(f, white, 17, [0, -9, 24], [1, 0.9, 1.15]);
    for (const side of [-1, 1]) {
      this.lump(f, black, 9, [side * 15, -12, 6], [1, 1.4, 0.7]);
      this.lump(f, pink, 4, [side * 15, -23, 7], [1, 0.5, 1]);
      this.rod(f, black, 5.5, [side * 21, -2, 44], [side * 33, -12, 60]);
      this.lump(f, black, 7.5, [side * 34, -13, 63]);
      this.lump(f, pink, 3.6, [side * 34, -19.4, 63], [1, 0.4, 1]);
      this.lump(f, fur, 5, [side * 14, 2, 81]);
      // The dark stripes run right over the eyes.
      this.lump(f, black, 7, [side * 8, -6, 72], [0.55, 1.6, 1.85]);
    }
    this.lump(f, white, 17, [0, -1, 67], [1.05, 1, 0.92]);
    this.lump(f, white, 8, [0, -18, 61], [0.9, 1.3, 0.8]);
    this.lump(f, black, 3.4, [0, -28, 63]);
    this.eyes(f, 3, 6.6, -17, 72);
    f.scale.setScalar(h / 90);
    group.add(f);
  }

  /** A steel mast with crossed bars and a lamp at the top. */
  private mast(group: THREE.Group, steel: THREE.MeshStandardMaterial, w: number, h: number): void {
    const at = (k: number, z: number): [number, number, number] => {
      const r = (w / 2) * (1 - 0.8 * z);
      return [k % 3 ? r : -r, k > 1 ? r : -r, z * h];
    };
    const steps = 5;
    for (let k = 0; k < 4; k++) {
      this.rod(group, steel, 1.4, at(k, 0), at(k, 1));
      for (let i = 0; i < steps; i++) {
        this.rod(group, steel, 0.7, at(k, i / steps), at((k + 1) % 4, (i + 1) / steps));
        this.rod(group, steel, 0.7, at(k, (i + 1) / steps), at((k + 1) % 4, (i + 1) / steps));
      }
    }
    this.lump(group, new THREE.MeshBasicMaterial({ color: "#ff5a3a" }), 3.4, [0, 0, h + 3]);
    for (const r of [7, 11]) {
      const wave = new THREE.Mesh(new THREE.TorusGeometry(r, 0.8, 6, 24), steel);
      wave.rotation.x = Math.PI / 2;
      wave.position.z = h + 3;
      group.add(wave);
    }
  }

  /** A round steel door with a wheel in the middle, half buried in the lawn. */
  private hatch(group: THREE.Group, steel: THREE.MeshStandardMaterial, w: number): void {
    const f = new THREE.Group();
    const dark = this.material("#3a4048", 0.6, 0.5);
    const yellow = this.material(this.look?.colors.flipperBand ?? "#ffd21f", 0.1, 0.5);
    const plate = (r: number, y: number, d: number, m: THREE.Material) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 40), m);
      p.position.y = y;
      f.add(p);
    };
    plate(w * 0.5, 3, 7, dark);
    plate(w * 0.44, -1, 6, steel);
    plate(w * 0.3, -4, 3, yellow);
    plate(w * 0.25, -5, 3, steel);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      this.lump(f, dark, w * 0.032, [Math.cos(a) * w * 0.37, -4, Math.sin(a) * w * 0.37]);
    }
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(w * 0.17, w * 0.022, 8, 30), dark);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = -11;
    f.add(wheel);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      const x = Math.cos(a) * w * 0.17;
      const z = Math.sin(a) * w * 0.17;
      this.rod(f, dark, w * 0.018, [-x, -11, -z], [x, -11, z]);
    }
    f.position.z = w * 0.46;
    group.add(f);
  }

  /** A radio for a very thick wrist: a green screen, two knobs and a strap. */
  private wristRadio(
    group: THREE.Group,
    main: THREE.MeshStandardMaterial,
    w: number,
    h: number,
  ): void {
    const dark = this.material("#2a2e2a", 0.1, 0.6);
    const strap = this.material("#6a4a30", 0, 0.9);
    const brass = this.material("#d8a848", 0.7, 0.35);
    this.block(group, strap, [w * 1.35, w * 0.36, h * 0.22], [0, 0, h * 0.18]);
    this.block(group, main, [w, w * 0.72, h * 0.5], [0, 0, h * 0.4]);
    this.block(group, dark, [w * 0.62, w * 0.5, h * 0.06], [-w * 0.1, 0, h * 0.66]);
    const glow = new THREE.MeshBasicMaterial({ color: "#2f7a46" });
    this.block(group, glow, [w * 0.54, w * 0.42, h * 0.04], [-w * 0.1, 0, h * 0.69]);
    const line = new THREE.MeshBasicMaterial({ color: "#a8ffb8" });
    // Two ears and a dial: the station for rabbits.
    for (const x of [-0.17, -0.08])
      this.block(group, line, [w * 0.035, w * 0.15, h * 0.02], [w * x, w * 0.1, h * 0.715]);
    this.block(group, line, [w * 0.17, w * 0.1, h * 0.02], [-w * 0.125, -w * 0.02, h * 0.715]);
    this.block(group, line, [w * 0.4, w * 0.02, h * 0.02], [-w * 0.1, -w * 0.13, h * 0.715]);
    for (const y of [-0.2, 0.08]) {
      const knob = this.cylinder(w * 0.09, h * 0.14, brass);
      knob.position.set(w * 0.36, w * y, h * 0.64);
      group.add(knob);
    }
    this.rod(group, brass, 1.2, [w * 0.36, w * 0.3, h * 0.6], [w * 0.62, w * 0.42, h * 1.5]);
    this.lump(group, brass, 2.4, [w * 0.62, w * 0.42, h * 1.5]);
  }

  /** The star of the film: long arms, three claws on each, and very tired eyes. */
  private sloth(group: THREE.Group, fur: THREE.MeshStandardMaterial, h: number): void {
    const f = new THREE.Group();
    const pale = this.material("#ead8b4", 0, 0.95);
    const dark = this.material("#4a3426", 0, 0.9);
    const claw = this.material("#f4ecd8", 0, 0.4);
    const moss = this.material("#7a9a4a", 0, 1);
    this.lump(f, fur, 34, [0, 2, 34], [1.05, 0.85, 1.05]);
    this.lump(f, pale, 23, [0, -14, 32], [0.95, 0.7, 1.05]);
    this.lump(f, fur, 25, [0, -4, 84], [1.18, 0.95, 0.92]);
    this.lump(f, pale, 21, [0, -15, 82], [1.05, 0.8, 0.86]);
    for (const side of [-1, 1]) {
      const eye = this.lump(f, dark, 7, [side * 9.6, -28, 84], [1.3, 0.5, 0.75]);
      eye.rotation.y = side * 0.45;
      this.lump(f, claw, 3.4, [side * 8.8, -31.4, 85], [1, 0.5, 0.8]);
      this.lump(f, dark, 2, [side * 8.4, -32.8, 84.4]);
      // Heavy lids: he has been awake for almost an hour.
      this.lump(f, pale, 4, [side * 8.8, -31.4, 87.6], [1.1, 0.6, 0.55]);
      this.rod(f, fur, 9.5, [side * 26, 0, 56], [side * 47, -12, 36]);
      this.rod(f, fur, 8.5, [side * 47, -12, 36], [side * 40, -26, 72]);
      this.lump(f, fur, 9.5, [side * 47, -12, 36]);
      this.lump(f, fur, 10, [side * 40, -26, 73]);
      for (const k of [-1, 0, 1])
        this.rod(f, claw, 1.9, [side * 40 + k * 5, -30, 78], [side * 40 + k * 6, -38, 92]);
      this.lump(f, fur, 13, [side * 19, -22, 10], [1, 1.3, 0.8]);
      for (const k of [-1, 0, 1])
        this.rod(f, claw, 1.8, [side * 19 + k * 5, -36, 8], [side * 19 + k * 6, -46, 4]);
    }
    this.lump(f, dark, 4.4, [0, -32, 77], [1.3, 0.8, 0.8]);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(9, 0.9, 6, 20, Math.PI), dark);
    smile.rotation.set(-Math.PI / 2, 0, 0);
    smile.position.set(0, -31.6, 73);
    f.add(smile);
    // Something green grows on anybody who sits still that long.
    for (const [x, y, z] of [
      [-12, 4, 104],
      [4, 0, 107],
      [16, 6, 101],
      [-22, 10, 62],
      [20, 12, 60],
    ] as const)
      this.lump(f, moss, 6, [x, y, z], [1.3, 1, 0.45]);
    f.scale.setScalar(h / 110);
    group.add(f);
  }

  /** A town train with lit windows and a round roof. */
  private wagon(
    group: THREE.Group,
    main: THREE.MeshStandardMaterial,
    w: number,
    l: number,
    h: number,
  ): void {
    const dark = this.material("#26302c", 0.2, 0.6);
    const cream = this.material("#f2e6c8", 0, 0.6);
    const light = new THREE.MeshBasicMaterial({ color: this.look?.colors.bulbs ?? "#ffe9a8" });
    this.block(group, main, [w, l, h * 0.62], [0, 0, h * 0.45]);
    this.block(group, cream, [w * 1.01, l * 1.02, h * 0.05], [0, 0, h * 0.42]);
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(l * 0.52, l * 0.52, w * 1.02, 24, 1, false, 0, Math.PI),
      dark,
    );
    roof.rotation.set(0, 0, Math.PI / 2);
    roof.scale.set(h / l / 2.2, 1, 1);
    roof.position.z = h * 0.74;
    group.add(roof);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w * 0.94;
      for (const side of [-1, 1])
        this.block(group, light, [(w / n) * 0.66, 1, h * 0.2], [x, side * (l / 2 + 0.4), h * 0.6]);
    }
    for (const x of [-0.34, -0.2, 0.2, 0.34])
      for (const side of [-1, 1]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.1, h * 0.1, 3, 18), dark);
        wheel.position.set(w * x, side * l * 0.42, h * 0.1);
        group.add(wheel);
      }
  }

  /** A spider knitted out of leftovers, in striped socks. It hangs over the pit. */
  private spider(group: THREE.Group, yarn: THREE.MeshStandardMaterial, w: number): void {
    const z = w / 100;
    const sock = this.material("#f2f2ea", 0, 0.9);
    const pink = this.material("#ff8ab0", 0, 0.8);
    this.lump(group, yarn, 17 * z, [0, 14 * z, 8 * z], [1, 1.1, 0.8]);
    this.lump(group, yarn, 12 * z, [0, -9 * z, 6 * z]);
    for (let k = 0; k < 4; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(15.5 * z, 0.9 * z, 6, 30), pink);
      ring.position.set(0, 14 * z, 8 * z);
      ring.rotation.set(1.2 + k * 0.5, k * 0.7, 0);
      ring.scale.set(1, 1.1, 0.9);
      group.add(ring);
    }
    this.eyes(group, 3.4 * z, 5 * z, -19 * z, 10 * z);
    for (const side of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const y = (6 - k * 6) * z;
        const a = 0.75 - k * 0.5;
        const knee: [number, number, number] = [side * 26 * z, y + Math.sin(a) * 18 * z, 20 * z];
        const foot: [number, number, number] = [side * 46 * z, y + Math.sin(a) * 34 * z, -6 * z];
        this.rod(group, yarn, 2.2 * z, [side * 8 * z, y - 4 * z, 7 * z], knee);
        this.rod(group, k % 2 ? sock : pink, 2.4 * z, knee, foot);
        this.lump(group, k % 2 ? pink : sock, 3.4 * z, foot);
      }
  }

  /** A paper kite with a tail of bows. */
  private kite(group: THREE.Group, main: THREE.MeshStandardMaterial, w: number): void {
    const white = this.material("#fffdf4", 0, 0.7);
    const half = (side: number, m: THREE.Material) => {
      const s = new THREE.Shape();
      s.moveTo(0, w * 0.6);
      s.lineTo(side * w * 0.42, w * 0.15);
      s.lineTo(0, -w * 0.6);
      s.closePath();
      const p = new THREE.Mesh(
        new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false }),
        m,
      );
      p.rotation.y = side * 0.16;
      group.add(p);
    };
    main.side = THREE.DoubleSide;
    half(1, main);
    half(-1, white);
    this.rod(group, this.material("#8a5a34", 0, 0.8), 0.9, [0, w * 0.6, 1], [0, -w * 0.6, 1]);
    for (let k = 0; k < 4; k++) {
      const x = Math.sin(k * 1.4) * w * 0.12;
      const y = -w * (0.72 + k * 0.17);
      this.lump(group, k % 2 ? main : white, w * 0.05, [x - w * 0.05, y, 0], [1.2, 0.7, 0.5]);
      this.lump(group, k % 2 ? main : white, w * 0.05, [x + w * 0.05, y, 0], [1.2, 0.7, 0.5]);
    }
  }

  /** A stone figure on a pillar: bat wings, big ears and a bad mood. */
  private gargoyle(group: THREE.Group, stone: THREE.MeshStandardMaterial, h: number): void {
    const f = new THREE.Group();
    const z = h / 78;
    const pillar = this.material("#8a8a98", 0.5, 0.4);
    const dark = this.material("#3a3450", 0, 0.7);
    this.block(f, pillar, [17, 13, 30], [0, 0, 15]);
    this.block(f, stone, [22, 18, 4], [0, 0, 31]);
    this.lump(f, stone, 9, [0, 1, 42], [1, 0.85, 1.05]);
    for (const side of [-1, 1]) {
      this.lump(f, stone, 5, [side * 7, -4, 37], [0.9, 1.2, 0.9]);
      this.lump(f, stone, 3, [side * 5, -8, 44], [0.8, 0.9, 1.8]);
      // A wing: three fingers with skin between them.
      const skin = new THREE.Shape();
      skin.moveTo(0, 0);
      skin.lineTo(side * 9, 17);
      skin.lineTo(side * 18, 9);
      skin.lineTo(side * 14, 3);
      skin.lineTo(side * 12, -5);
      skin.lineTo(side * 6, -4);
      skin.closePath();
      const g = new THREE.ExtrudeGeometry(skin, { depth: 1.6, bevelEnabled: false });
      g.rotateX(Math.PI / 2);
      const wing = new THREE.Mesh(g, stone);
      wing.position.set(side * 5, 7, 49);
      wing.rotation.z = side * 0.35;
      wing.castShadow = true;
      f.add(wing);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 8), stone);
      ear.rotation.x = Math.PI / 2;
      ear.rotation.y = side * 0.5;
      ear.position.set(side * 6.4, -2, 66);
      f.add(ear);
      this.lump(f, new THREE.MeshBasicMaterial({ color: "#ffd24a" }), 1.5, [side * 3, -9.4, 60]);
      const brow = this.block(f, dark, [5, 1.4, 1.5], [side * 3.2, -9.8, 62.4]);
      brow.rotation.y = side * 0.4;
    }
    this.lump(f, stone, 8, [0, -3, 58], [1, 0.9, 0.95]);
    this.lump(f, stone, 4, [0, -10, 55], [1.1, 0.8, 0.7]);
    this.block(f, dark, [6, 1, 1], [0, -13, 54]);
    f.scale.setScalar(z);
    group.add(f);
  }

  /** Straw, a checked shirt and a hat that is too big. */
  private scarecrow(group: THREE.Group, straw: THREE.MeshStandardMaterial, h: number): void {
    const z = h / 100;
    const figure = new THREE.Group();
    const shirt = this.material(this.look?.colors.flipperBand ?? "#d8432e", 0, 0.8);
    const hat = this.material("#7a5230", 0, 0.8);
    const red = this.material("#d8432e", 0, 0.6);
    const pole = this.cylinder(2.6, 40, hat);
    figure.add(pole);
    this.block(figure, shirt, [26, 13, 30], [0, 0, 42]);
    for (const side of [-1, 1]) {
      this.block(figure, shirt, [24, 9, 9], [side * 23, 0, 51]);
      for (let k = 0; k < 5; k++) {
        const s = this.block(figure, straw, [12, 1.2, 1.2], [side * 38, 0, 51]);
        s.rotation.set(0, side * (k - 2) * 0.3, side * (k - 2) * 0.24);
      }
    }
    for (let k = 0; k < 7; k++) {
      const s = this.block(figure, straw, [1.3, 1.3, 13], [-10 + k * 3.3, 0, 24]);
      s.rotation.y = (k - 3) * 0.09;
    }
    this.block(figure, straw, [9, 0.8, 9], [6, -7, 38]);
    this.lump(figure, straw, 13, [0, -1, 70], [1, 0.95, 1]);
    this.eyes(figure, 2.7, 5, -12.4, 73);
    this.lump(figure, red, 2.6, [0, -14, 68]);
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(5.4, 0.7, 6, 14, Math.PI),
      this.material("#3a2418", 0, 0.7),
    );
    smile.rotation.set(-Math.PI / 2, 0, Math.PI);
    smile.position.set(0, -12.6, 66);
    figure.add(smile);
    const brim = this.cylinder(22, 2.4, hat);
    brim.position.set(0, 4, 81);
    brim.rotation.x = -0.3;
    const crown = this.cylinder(12, 16, hat, 9.5);
    crown.position.set(0, 4, 82);
    crown.rotation.x = -0.3;
    const band = this.cylinder(12.4, 4, red);
    band.position.set(0, 4, 83);
    band.rotation.x = -0.3;
    figure.add(brim, crown, band);
    const flower = this.lump(figure, this.material("#ffd24a", 0, 0.5), 3, [9, -7, 88]);
    flower.scale.setScalar(0.9);
    // He leans back to look up at the player.
    figure.rotation.x = -0.34;
    figure.scale.setScalar(z);
    group.add(figure);
  }
  /** A tin bucket full of soil and curious worms. */
  private bucket(group: THREE.Group, tin: THREE.MeshStandardMaterial, w: number, h: number): void {
    tin.metalness = 0.6;
    const r = w / 2;
    const body = this.cylinder(r * 0.74, h, tin, r);
    group.add(body);
    for (const [z, q] of [
      [h, 1],
      [h * 0.3, 0.82],
      [h * 0.68, 0.92],
    ] as const) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * q, 1.1, 8, 32), tin);
      hoop.position.z = z;
      group.add(hoop);
    }
    const soil = this.cylinder(r * 0.94, 1.6, this.material("#5a3a24", 0, 1));
    soil.position.z = h - 2.4;
    group.add(soil);
    const pink = this.material("#f09a94", 0, 0.45);
    for (const [x, y, lean, tall] of [
      [-r * 0.42, 0, -0.4, 13],
      [r * 0.3, -r * 0.25, 0.35, 16],
      [r * 0.05, r * 0.36, 0.05, 11],
    ] as const) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, y, h - 3),
        new THREE.Vector3(x + lean * 5, y, h + tall * 0.4),
        new THREE.Vector3(x + lean * 1, y - 2, h + tall * 0.75),
        new THREE.Vector3(x + lean * 12, y - 4, h + tall),
      ]);
      const worm = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 2.3, 8), pink);
      worm.castShadow = true;
      group.add(worm);
      const head = new THREE.Group();
      head.position.set(x + lean * 12, y - 4, h + tall);
      this.lump(head, pink, 3.2, [0, 0, 0]);
      this.eyes(head, 1.2, 1.3, -2.4, 1.4);
      group.add(head);
    }
    const grip = new THREE.Mesh(new THREE.TorusGeometry(r, 0.9, 6, 24, Math.PI), tin);
    grip.rotation.set(Math.PI / 2 - 1.15, 0, 0);
    grip.position.z = h;
    group.add(grip);
  }

  /** A big dinosaur mother with an apron. Her mouth opens while the lamp is on. */
  private rex(
    group: THREE.Group,
    skin: THREE.MeshStandardMaterial,
    h: number,
    lamp: string | undefined,
  ): void {
    const z = h / 120;
    const f = new THREE.Group();
    const belly = this.material("#ffe9c4", 0, 0.6);
    const spot = this.material(this.look?.colors.accent ?? "#ff7a59", 0, 0.6);
    const white = this.material("#fffdf4", 0, 0.3);
    this.lump(f, skin, 27, [0, 4, 34], [1, 0.85, 1.15]);
    this.lump(f, belly, 21, [0, -7, 32], [0.9, 0.75, 1.1]);
    this.lump(f, skin, 17, [0, 0, 66], [1, 0.9, 1.3]);
    // An apron with a pocket, tied round the neck.
    this.block(f, white, [30, 1.6, 30], [0, -24, 32]);
    this.block(f, spot, [14, 1.8, 10], [0, -25, 28]);
    for (const side of [-1, 1]) {
      this.lump(f, skin, 11, [side * 20, -4, 10], [0.9, 1.5, 0.8]);
      const arm = this.lump(f, skin, 6, [side * 20, -18, 48], [0.8, 1.6, 0.8]);
      arm.rotation.x = 0.4;
      for (const k of [-1, 0, 1]) this.lump(f, white, 1.8, [side * 20 + k * 5, -20, 6]);
    }
    const head = new THREE.Group();
    head.position.set(0, -2, 84);
    this.lump(head, skin, 19, [0, 4, 10], [1, 1, 0.86]);
    this.lump(head, skin, 16, [0, -17, 8], [1, 1.15, 0.66]);
    for (const side of [-1, 1]) {
      this.lump(head, this.material("#5a3540", 0, 0.6), 1.7, [side * 5, -34, 11]);
      this.lump(head, skin, 7.4, [side * 9, -6, 22]);
    }
    this.eyes(head, 5.6, 9, -10.6, 24);
    // Curlers and a bow: she was on her way to bed.
    for (const x of [-10, 0, 10]) {
      const curler = this.cylinder(4, 13, this.material("#e88ab8", 0, 0.5));
      curler.rotation.y = Math.PI / 2;
      curler.position.set(x - 6.5, 9, 28 - Math.abs(x) * 0.3);
      head.add(curler);
    }
    for (let k = 0; k < 6; k++) {
      this.lump(
        head,
        white,
        2.2,
        [-11 + k * 4.4, -29 + Math.abs(k - 2.5) * 2.2, 0],
        [0.8, 0.8, 1.5],
      );
    }
    const jaw = new THREE.Group();
    jaw.position.set(0, 0, 2);
    this.lump(jaw, skin, 14, [0, -15, -5], [1, 1.2, 0.42]);
    this.lump(jaw, this.material("#c0405a", 0, 0.5), 9, [0, -15, -1.6], [1, 1.3, 0.3]);
    for (let k = 0; k < 5; k++) {
      this.lump(jaw, white, 1.9, [-9 + k * 4.5, -27 + Math.abs(k - 2) * 2.4, 0], [0.8, 0.8, 1.4]);
    }
    head.add(moving(jaw));
    f.add(head);
    const tail = this.lump(f, skin, 12, [16, 26, 14], [1.6, 1, 0.7]);
    tail.rotation.z = 0.5;
    for (const [x, y, s] of [
      [-16, 14, 58],
      [14, 14, 74],
      [-20, 8, 36],
    ] as const) {
      this.lump(f, spot, 5, [x, y, s], [1, 1, 1]);
    }
    f.scale.setScalar(z);
    group.add(f);
    let open = 0;
    this.updaters.push((_, time) => {
      const eats = lamp !== undefined && (this.modes.get(lamp) ?? "off") !== "off";
      const goal = eats ? 0.32 + 0.3 * Math.sin(time * 13) : 0.12;
      open += (goal - open) * 0.3;
      jaw.rotation.x = open;
    });
  }
  /** A pedal car with a horn and a small driver. */
  private pedalCar(
    group: THREE.Group,
    paint: THREE.MeshStandardMaterial,
    w: number,
    l: number,
    h: number,
  ): void {
    const dark = this.material("#2a2630", 0, 0.6);
    const chrome = this.material("#e8edf0", 0.9, 0.2);
    const cream = this.material("#fff2d4", 0, 0.5);
    this.block(group, paint, [w * 0.72, l * 0.92, h * 0.42], [0, 0, h * 0.42]);
    this.lump(group, paint, w * 0.36, [0, -l * 0.42, h * 0.42], [1, 0.7, h * 0.0165]);
    this.block(group, dark, [w * 0.5, l * 0.36, 2], [0, l * 0.12, h * 0.64]);
    for (const x of [-1, 1]) {
      for (const y of [-0.3, 0.32]) {
        const wheel = this.cylinder(h * 0.32, 6, dark);
        wheel.rotation.y = Math.PI / 2;
        wheel.position.set(x * w * 0.4 - 3, y * l, h * 0.3);
        const hub = this.cylinder(h * 0.15, 7, chrome);
        hub.rotation.y = Math.PI / 2;
        hub.position.set(x * w * 0.4 - 3.5, y * l, h * 0.3);
        group.add(wheel, hub);
      }
      this.lump(group, this.material("#ffe9a0", 0, 0.2), 3.6, [x * w * 0.22, -l * 0.6, h * 0.55]);
    }
    this.block(group, chrome, [w * 0.78, 3, 3.4], [0, -l * 0.66, h * 0.26]);
    this.block(group, cream, [w * 0.1, l * 0.5, 0.8], [0, -l * 0.24, h * 0.64]);
    const baby = this.material("#7cc27a", 0, 0.6);
    this.lump(group, baby, 10, [0, l * 0.14, h * 0.85]);
    this.lump(group, baby, 8.4, [0, l * 0.04, h * 1.22], [1, 1.1, 0.9]);
    this.eyes(group, 2.5, 4, -l * 0.06, h * 1.36);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(6, 1.1, 8, 20), dark);
    wheel.position.set(0, -l * 0.1, h * 0.82);
    wheel.rotation.x = 1.1;
    group.add(wheel);
  }
  /** Four big wooden blocks, not very straight. */
  private toyBlocks(
    group: THREE.Group,
    first: THREE.MeshStandardMaterial,
    w: number,
    h: number,
  ): void {
    const paints = [
      first,
      ...["#4fb0a0", "#ff7a59", "#8f6cc8"].map((c) => this.material(c, 0, 0.5)),
    ];
    const face = this.material("#fff6e0", 0, 0.5);
    const size = h / 4;
    const s = Math.min(size, w * 0.62);
    paints.forEach((paint, i) => {
      const cube = new THREE.Group();
      this.block(cube, paint, [s, s, size * 0.97], [0, 0, 0]);
      this.block(cube, face, [s * 0.7, 1, size * 0.68], [0, -s / 2, 0]);
      this.block(cube, face, [1, s * 0.7, size * 0.68], [s / 2, 0, 0]);
      const mark =
        i % 2 === 0
          ? this.lump(cube, paint, s * 0.2, [0, -s / 2 - 0.4, 0], [1, 0.2, 1])
          : this.block(cube, paint, [s * 0.34, 1.4, s * 0.34], [0, -s / 2 - 0.3, 0]);
      if (i === 1) mark.rotation.y = Math.PI / 4;
      cube.position.set([0, 3, -2, 2][i] ?? 0, 0, size * (i + 0.5));
      cube.rotation.z = [0.1, -0.22, 0.3, -0.1][i] ?? 0;
      group.add(cube);
    });
  }
  /** Three small dinosaurs side by side, looking over the edge. */
  private babies(group: THREE.Group, first: THREE.MeshStandardMaterial, h: number): void {
    const paints = [first, this.material("#ffb84a", 0, 0.6), this.material("#8f9ae0", 0, 0.6)];
    const belly = this.material("#fff0d0", 0, 0.6);
    paints.forEach((paint, i) => {
      const f = new THREE.Group();
      this.lump(f, paint, 11, [0, 0, 11], [0.9, 0.85, 1.1]);
      this.lump(f, belly, 8, [0, -4, 10], [0.85, 0.8, 1]);
      this.lump(f, paint, 9.4, [0, -1, 27], [1, 1, 0.92]);
      this.lump(f, paint, 6.4, [0, -9, 25], [1, 0.9, 0.7]);
      this.eyes(f, 2.8, 4, -8.4, 31);
      for (let k = 0; k < 3; k++)
        this.lump(f, belly, 2.4, [0, 4 + k * 2, 35 - k * 7], [0.6, 1, 1.2]);
      for (const side of [-1, 1]) this.lump(f, paint, 3.4, [side * 9, -6, 15], [0.8, 1.4, 0.8]);
      f.position.x = (i - 1) * 21;
      f.position.z = i === 1 ? 4 : 0;
      f.rotation.z = (1 - i) * 0.24;
      f.scale.setScalar(h / 38);
      group.add(f);
    });
  }

  /** A mole that pushes a heap of soil along its groove and peeps out of it. */
  /** A sculpted figure that travels along its path, and sinks when it is hit. */
  private traveller(part: PartOf<"roamer">): void {
    const r = part.radius;
    const size = this.look?.models?.[part.id]?.size ?? [r * 2, r * 2.4, r * 2.6];
    const place = moving(new THREE.Group());
    const figure = moving(new THREE.Group());
    const sculpture = this.sculpture(part.id, size);
    if (sculpture) figure.add(sculpture);
    else {
      const plain = new THREE.Mesh(
        new THREE.ConeGeometry(r, size[2], 20),
        this.material(part.color ?? "#6a7480"),
      );
      plain.rotation.x = Math.PI / 2;
      plain.position.z = size[2] / 2;
      figure.add(plain);
    }
    // Rings on the surface show where it is, even below.
    const rings = [1.1, 1.7].map((k) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r * k, r * k + 1.6, 40),
        new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4 }),
      );
      ring.position.z = 0.9;
      place.add(moving(ring));
      return ring;
    });
    place.add(figure);
    this.add(place);
    let duck = 1;
    this.updaters.push((s, time) => {
      duck += ((s[part.id] ?? 1) - duck) * 0.2;
      place.position.set(s[`${part.id}.x`] ?? 0, s[`${part.id}.y`] ?? 0, 0);
      figure.position.z = -size[2] * duck;
      figure.visible = duck < 0.97;
      figure.rotation.y = Math.sin(time * 2.3) * 0.1;
      figure.rotation.z = Math.sin(time * 1.7) * 0.16;
      rings.forEach((ring, k) => {
        const grow = (time * 0.6 + k * 0.5) % 1;
        ring.scale.setScalar(0.7 + grow * 0.7);
        ring.material.opacity = 0.45 * (1 - grow);
      });
    });
  }
  /** Climbs along the wall on its stump. */
  private wallHand(part: PartOf<"roamer">): void {
    for (let i = 1; i < part.path.length; i++) {
      const a = part.path[i - 1];
      const b = part.path[i];
      if (a && b) this.add(this.bar(a, b, 3, 1, this.material("#141012", 0.6, 0.5)));
    }
    const hand = new THREE.Group();
    const skin = this.look?.parts?.[part.id] ?? part.color ?? "#c8a890";
    grim.severedHand(hand, skin, (part.radius * 2) / 15);
    mergeStatic(hand);
    hand.rotation.z = Math.PI / 2 - 0.5;
    this.add(moving(hand));
    let duck = 1;
    this.updaters.push((s, time) => {
      duck += ((s[part.id] ?? 1) - duck) * 0.3;
      hand.position.set(
        s[`${part.id}.x`] ?? 0,
        s[`${part.id}.y`] ?? 0,
        -66 * duck + Math.abs(Math.sin(time * 5)) * 1.5,
      );
      hand.visible = duck < 0.97;
      hand.rotation.x = Math.sin(time * 5) * 0.08;
    });
  }
  private mole(part: PartOf<"roamer">): void {
    const soil = this.material("#6a452c", 0, 0.95);
    for (let i = 1; i < part.path.length; i++) {
      const a = part.path[i - 1];
      const b = part.path[i];
      if (a && b) this.add(this.bar(a, b, 5, 0.6, this.material("#3a2618", 0, 1)));
    }
    const heap = new THREE.Group();
    const r = part.radius;
    const mound = new THREE.Mesh(new THREE.SphereGeometry(r * 1.45, 20, 12), soil);
    mound.scale.z = 0.42;
    heap.add(mound);
    for (let k = 0; k < 9; k++) {
      const crumb = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + (k % 3), 0), soil);
      const a = (k / 9) * Math.PI * 2;
      crumb.position.set(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4, 1.5);
      heap.add(crumb);
    }
    const mole = new THREE.Group();
    const fur = this.material(this.look?.parts?.[part.id] ?? part.color ?? "#4a4058", 0, 0.8);
    const pink = this.material("#f0a0a0", 0, 0.5);
    const ball = (size: number, x: number, y: number, z: number, m: THREE.Material, flat = 1) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(size, 18, 14), m);
      s.position.set(x, y, z);
      s.scale.y = flat;
      s.castShadow = true;
      mole.add(s);
      return s;
    };
    ball(r, 0, 0, 14, fur);
    ball(r * 0.94, 0, 0, 24, fur);
    ball(r * 0.5, 0, -r * 0.78, 24, fur);
    ball(3.2, 0, -r * 1.24, 25, pink);
    for (const side of [-1, 1]) {
      ball(4.4, side * 5, -r * 0.7, 30, this.material("#ffffff", 0, 0.3));
      ball(2.2, side * 5, -r * 0.98, 30, this.material("#141018", 0, 0.2));
      const paw = ball(5, side * (r + 1), -5, 12, pink, 0.6);
      paw.scale.x = 0.8;
    }
    ball(2.6, 0, -r * 0.98, 18.5, this.material("#fff8e8", 0, 0.3), 0.6);
    heap.add(mole);
    this.add(moving(heap));
    let duck = 1;
    this.updaters.push((s, time) => {
      duck += ((s[part.id] ?? 1) - duck) * 0.3;
      heap.position.set(s[`${part.id}.x`] ?? 0, s[`${part.id}.y`] ?? 0, 0);
      mole.position.z = -40 * duck;
      mole.visible = duck < 0.97;
      mole.rotation.z = Math.sin(time * 3.1) * 0.22;
    });
  }
  /** A door sign that swings out across a lane. */
  private shield(part: PartOf<"kicker">): void {
    const pivot = new THREE.Group();
    const color = part.color ?? this.table.theme.accent;
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(30, 3, 26),
      this.material(this.look?.parts?.[part.id] ?? color, 0.1, 0.4),
    );
    plate.castShadow = true;
    plate.position.set(15, 0, 15);
    pivot.add(plate);
    const face = this.material(this.look?.colors.flipper ?? "#ffffff", 0, 0.5);
    const line = this.material(this.look?.colors.edge ?? "#ffffff", 0.4, 0.4);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 1.5, 8, 24), face);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(15, -1.8, 18);
    pivot.add(ring);
    for (const z of [4, 27]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(31, 3.8, 1.6), line);
      edge.position.set(15, 0, z);
      pivot.add(edge);
    }
    const middle = part.pos[0] < this.table.playfield.width / 2;
    // Hinged at the outer wall.
    pivot.position.set(part.pos[0] + (middle ? -15 : 15), part.pos[1] - 16, 0);
    this.add(moving(pivot));
    let turn = 0;
    this.updaters.push((s) => {
      turn += ((s[`${part.id}.on`] ?? 0) - turn) * 0.12;
      const kick = (s[part.id] ?? 0) * 10;
      pivot.rotation.z = middle ? (1 - turn) * -1.45 : Math.PI + (1 - turn) * 1.45;
      pivot.position.y = part.pos[1] - 16 + kick;
    });
  }
  /** Printed rings on the face of a target. */
  private bullseye(
    target: THREE.Mesh,
    a: readonly [number, number],
    b: readonly [number, number],
    color = "#ffffff",
  ): void {
    if (!this.look) return;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const size = Math.min(24, l - 2);
    const rings = this.rings.get(color) ?? bullseyeTexture(color);
    this.rings.set(color, rings);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ map: rings, transparent: true }),
    );
    // Both sides, since a target can face either way.
    for (const side of [-1, 1]) {
      const f = face.clone();
      f.rotation.x = Math.PI / 2;
      if (side > 0) f.rotation.y = Math.PI;
      f.position.set(l / 2, side * 3.2, 16);
      target.add(f);
    }
  }

  private buildFlipper(part: PartOf<"flipper">): void {
    const { length: l, baseRadius: r1, tipRadius: r2 } = part;
    const outline = (grow: number) => {
      const a = Math.acos((r1 - r2) / l);
      const s = new THREE.Shape();
      s.absarc(0, 0, r1 + grow, a, Math.PI * 2 - a, false);
      s.absarc(l, 0, r2 + grow, -a, a, false);
      s.closePath();
      return s;
    };
    const group = new THREE.Group();
    const bat = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline(-1.5), {
        depth: 21,
        bevelEnabled: true,
        bevelSize: 1,
        bevelThickness: 1.5,
        bevelSegments: 3,
        curveSegments: 20,
      }),
      this.material(this.table.theme.flipper, 0, 0.3),
    );
    bat.position.z = 4;
    const rubber = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline(0), { depth: 11, bevelEnabled: false, curveSegments: 20 }),
      this.material(this.look?.colors.flipperBand ?? "#d8372c", 0, 0.75),
    );
    rubber.position.z = 9;
    group.add(bat, rubber);
    group.position.set(part.pos[0], part.pos[1], 0);
    this.add(moving(group));
    const rest = (part.restDeg * Math.PI) / 180;
    const stroke = (part.strokeDeg * Math.PI) / 180;
    this.updaters.push((s) => {
      const angle = rest + stroke * (s[part.id] ?? 0);
      group.rotation.z = part.side === "left" ? angle : Math.PI - angle;
    });
  }

  private buildBumper(part: PartOf<"popBumper">): void {
    const group = new THREE.Group();
    group.add(this.cylinder(part.radius, 6, this.material("#e9e4d6", 0, 0.5)));
    const body = this.cylinder(part.radius * 0.72, 40, this.material("#f3efe4", 0, 0.5));
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(part.radius * 0.95, 2.4, 10, 32),
      this.material("#e3e8ec", 1, 0.2),
    );
    const colors = this.look?.colors;
    const capMaterial = this.material(colors?.bumper ?? "#d92f2f", 0, 0.3);
    capMaterial.emissive = new THREE.Color(colors?.bumperGlow ?? "#ff3b2e");
    const cap = this.cylinder(part.radius * 1.15, 9, capMaterial, part.radius * 0.8);
    cap.position.z = 40;
    group.add(body, moving(ring), moving(cap));
    const art = this.picture("bumperCap");
    if (art) {
      const lid = new THREE.Mesh(
        new THREE.CircleGeometry(part.radius * 1.02, 32),
        this.print(art, 0.25, 2),
      );
      lid.position.z = 49.3;
      cap.scale.set(1.12, 1.12, 1);
      group.add(lid);
      this.bulb(part.pos[0], part.pos[1], 30, 120);
    }
    group.position.set(part.pos[0], part.pos[1], 0);
    this.add(group);
    this.updaters.push((s) => {
      const v = s[part.id] ?? 0;
      ring.position.z = 30 - 20 * v;
      capMaterial.emissiveIntensity = 0.12 + 1.9 * v;
    });
  }

  /** A plate on pillars. Its picture comes from the plastics, so it is painted with them. */
  private buildDeck(part: PartOf<"deck">): void {
    if (part.z < 0) {
      this.cellar(part);
      return;
    }
    if (this.look?.art.plastics) this.plastic(part.outline, part.z - 2.6);
    else {
      const shape = new THREE.Shape(part.outline.map(([x, y]) => new THREE.Vector2(x, y)));
      const plate = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, { depth: 3, bevelEnabled: false }),
        this.material(part.color ?? "#3f6b4a", 0, 0.4),
      );
      plate.position.z = part.z - 3;
      this.add(plate);
    }
    const steel = this.material("#cfd6dc", 1, 0.3);
    const cx = part.outline.reduce((n, p) => n + p[0], 0) / part.outline.length;
    const cy = part.outline.reduce((n, p) => n + p[1], 0) / part.outline.length;
    for (const [x, y] of part.outline) {
      const l = Math.hypot(cx - x, cy - y) || 1;
      const pillar = this.cylinder(3, part.z - 3, steel);
      pillar.position.set(x + ((cx - x) / l) * 5, y + ((cy - y) / l) * 5, 0);
      this.add(pillar);
    }
  }

  /** The first plate of a ramp, which lifts to let the ball go under. */
  private flap(part: PartOf<"ramp">, at: THREE.Vector3, side: THREE.Vector3): void {
    const id = part.diverter?.id ?? "";
    const arm = new THREE.Group();
    const steel = this.material("#a8b0b4", 0.85, 0.32);
    this.block(arm, steel, [part.width * 0.92, 34, 1.4], [0, -17, 0]);
    this.block(
      arm,
      this.material(this.table.theme.accent, 0, 0.5),
      [part.width * 0.92, 3, 1.8],
      [0, -32, 0],
    );
    const hinge = moving(new THREE.Group());
    hinge.add(moving(arm));
    hinge.position.set(at.x - side.y * -30, at.y + side.x * -30, 12);
    hinge.position.set(at.x + side.y * 34, at.y - side.x * 34, 13);
    hinge.rotation.z = Math.atan2(-side.y, -side.x);
    this.add(hinge);
    let up = 0;
    this.updaters.push((s) => {
      up += ((s[id] ?? 0) - up) * 0.15;
      arm.rotation.x = 0.36 - up * 1.15;
      arm.position.z = up * 16;
    });
  }
  private buildRamp(part: PartOf<"ramp">): void {
    const curve = new THREE.CatmullRomCurve3(
      part.path.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      "catmullrom",
      0.5,
    );
    const n = part.path.length * 14;
    const points = curve.getSpacedPoints(n);
    const w = part.width / 2;
    const sideOf = (i: number) => {
      const t = (points[Math.min(n, i + 1)] as THREE.Vector3)
        .clone()
        .sub(points[Math.max(0, i - 1)] as THREE.Vector3);
      return new THREE.Vector3(-t.y, t.x, 0).normalize();
    };
    const split = Math.round(n * Math.min(1, part.wireFrom));
    const color = part.color ?? "#ffffff";
    const columns = this.look?.ramps?.length ?? 1;
    const column = (this.look?.ramps?.indexOf(part.id) ?? 0) / columns;
    const art = column >= 0 ? this.picture("ramps") : undefined;
    const strip = (
      offsetA: number,
      zA: number,
      offsetB: number,
      zB: number,
      opacity: number,
      map?: THREE.Texture,
    ) => {
      const pos: number[] = [];
      const uv: number[] = [];
      const index: number[] = [];
      for (let i = 0; i <= split; i++) {
        const p = points[i] as THREE.Vector3;
        const s = sideOf(i);
        pos.push(p.x + s.x * offsetA, p.y + s.y * offsetA, p.z + zA);
        pos.push(p.x + s.x * offsetB, p.y + s.y * offsetB, p.z + zB);
        uv.push(column + 1 / columns, i / split, column, i / split);
        if (i < split) {
          const k = i * 2;
          index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(index);
      g.computeVertexNormals();
      const m = new THREE.MeshStandardMaterial({
        color: map ? "#ffffff" : color,
        map: map ?? null,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        roughness: 0.15,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.renderOrder = 2;
      this.add(mesh, false);
    };
    if (part.flap && part.diverter) this.flap(part, points[0] as THREE.Vector3, sideOf(0));
    strip(-w, 0.8, w, 0.8, art ? 0.8 : 0.42, art);
    strip(-w, 0, -w, 22, 0.3);
    strip(w, 0, w, 22, 0.3);
    if (part.bridge) this.suspension(points, sideOf, part.bridge, w, color);
    if (split >= n - 1) return;
    const steel = this.material("#dbe2e8", 1, 0.22);
    const rail = (offset: number, up: number) => {
      const line: THREE.Vector3[] = [];
      for (let i = split; i <= n; i++) {
        const s = sideOf(i);
        line.push(
          (points[i] as THREE.Vector3)
            .clone()
            .addScaledVector(s, offset)
            .setZ((points[i] as THREE.Vector3).z + up),
        );
      }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), line.length * 2, 1.4, 7);
      const m = new THREE.Mesh(g, steel);
      m.castShadow = true;
      this.here.add(m);
    };
    rail(-8, 2);
    rail(8, 2);
    rail(-15, 16);
    rail(15, 16);
    for (let i = split; i <= n; i += 9) {
      const p = points[i] as THREE.Vector3;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(16, 1.1, 6, 18, Math.PI), steel);
      const s = sideOf(i);
      hoop.position.set(p.x, p.y, p.z + 16);
      // Half circle under the rails, across the direction of travel.
      hoop.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(
          s,
          new THREE.Vector3(0, 0, -1),
          new THREE.Vector3().crossVectors(s, new THREE.Vector3(0, 0, -1)),
        ),
      );
      this.here.add(hoop);
    }
  }

  /** Drawbridge, portcullis and crocodile: one target each, moved by a motor. */
  private motorTarget(part: PartOf<"targetBank">): void {
    const wide = Math.hypot(part.b[0] - part.a[0], part.b[1] - part.a[1]);
    const group = moving(new THREE.Group());
    group.position.set((part.a[0] + part.b[0]) / 2, (part.a[1] + part.b[1]) / 2, 0);
    group.rotation.z = Math.atan2(part.b[1] - part.a[1], part.b[0] - part.a[0]);
    const body = moving(new THREE.Group());
    const main = this.material(part.color ?? "#8a5a34", 0, 0.6);
    const iron = this.material("#3a4048", 0.7, 0.45);
    const box = (
      w: number,
      d: number,
      h: number,
      m: THREE.Material,
      x: number,
      z: number,
      y = 0,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), m);
      mesh.position.set(x, y, z);
      body.add(mesh);
    };
    let move: (down: number) => void;
    if (part.look === "drawbridge") {
      const n = 5;
      for (let i = 0; i < n; i++) {
        box(wide / n - 1, 4, 42, main, (i + 0.5 - n / 2) * (wide / n), 21);
      }
      for (const z of [9, 33]) box(wide, 1.4, 4, iron, 0, z, -2.4);
      for (const x of [-0.36, 0.36]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.8, 6, 16), iron);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x * wide, -3.4, 36);
        body.add(ring);
      }
      // Folds towards the player and lies flat over the moat.
      move = (down) => {
        body.rotation.x = (down * Math.PI) / 2;
        body.position.z = down * -1.4;
      };
    } else if (part.look === "portcullis") {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5 - n / 2) * (wide / n);
        box(2.6, 2.6, 40, iron, x, 24);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 8), iron);
        tip.rotation.x = -Math.PI / 2;
        tip.position.set(x, 0, 2.5);
        body.add(tip);
      }
      for (const z of [12, 25, 38]) box(wide, 2, 2.6, iron, 0, z);
      move = (down) => {
        body.position.z = down * 36;
      };
    } else if (part.look === "gong") {
      // A round bronze plate in rings, which is pulled up out of the way.
      const r = wide * 0.52;
      const bronze = this.material(part.color ?? "#b07a3a", 0.75, 0.35);
      const dark = this.material("#6a4420", 0.6, 0.5);
      for (const [size, y, m] of [
        [1, 0, bronze],
        [0.8, -1.2, dark],
        [0.72, -2, bronze],
        [0.34, -3, dark],
        [0.26, -4.4, bronze],
      ] as const) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * size, r * size, 3, 48), m);
        ring.position.set(0, y, r + 1);
        body.add(ring);
      }
      move = (down) => {
        body.position.z = down * 46;
      };
    } else if (part.look === "model") {
      const tall = this.look?.models?.[part.id]?.size?.[2] ?? wide * 1.2;
      const figure = this.sculpture(part.id, [wide, wide, tall]);
      if (figure) body.add(figure);
      else box(wide, 10, tall, main, 0, tall / 2);
      move = (down) => {
        body.position.z = down * -tall;
        body.visible = down < 0.97;
      };
    } else if (part.look === "head") {
      // A trapdoor in the floor, and a head that comes up through it.
      const odd = part.a[0] < this.table.playfield.width / 2;
      grim.head(
        body,
        {
          skin: this.look?.parts?.[part.id] ?? part.color ?? "#9aa890",
          hair: odd ? "#2a1c14" : "#a88a3a",
          eyes: "#fff6c0",
          jaw: odd ? 0.7 : 1,
          long: !odd,
          blood: true,
        },
        wide / 24,
      );
      move = (down) => {
        body.position.z = down * -52;
        body.visible = down < 0.97;
      };
      const hole = new THREE.Mesh(
        new THREE.PlaneGeometry(wide * 1.1, wide * 1.1),
        this.material("#050404", 0, 1),
      );
      hole.position.z = 0.5;
      const lid = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const plank = this.block(
          lid,
          main,
          [wide * 0.26, wide * 1.08, 2],
          [(k - 1.5) * wide * 0.27, -wide * 0.54, 1],
        );
        plank.material = this.material(k % 2 ? "#5a4028" : "#4c3522", 0, 0.95);
      }
      lid.position.set(0, wide * 0.54, 0.6);
      group.add(hole, moving(lid));
      this.updaters.push((s) => {
        lid.rotation.x = -(1 - (s[part.id] ?? 0)) * 1.75;
      });
    } else {
      const pale = this.material("#e9e6b0", 0, 0.5);
      const white = this.material("#fffdf0", 0, 0.3);
      const dark = this.material("#10160f", 0, 0.4);
      const ball = (
        r: number,
        m: THREE.Material,
        x: number,
        y: number,
        z: number,
        s = [1, 1, 1],
      ) => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), m);
        mesh.position.set(x, y, z);
        mesh.scale.set(s[0] ?? 1, s[1] ?? 1, s[2] ?? 1);
        body.add(mesh);
      };
      const w = wide / 2;
      ball(w * 0.95, main, 0, 5, 14, [1, 0.62, 1.25]);
      ball(w * 0.7, pale, 0, 0, 10, [0.9, 0.55, 1.1]);
      // Snout with nostrils and teeth.
      ball(w * 0.66, main, 0, -7, 24, [1.1, 1.25, 0.5]);
      ball(w * 0.6, main, 0, -5, 17, [1.1, 1.1, 0.4]);
      for (const side of [-1, 1]) {
        ball(w * 0.13, dark, side * w * 0.3, -w * 0.5 - 11, 28);
        ball(w * 0.36, main, side * w * 0.5, 2, 32);
        ball(w * 0.27, white, side * w * 0.5, -2, 33);
        ball(w * 0.13, dark, side * w * 0.47, -5.2, 33.5);
        for (let k = 0; k < 3; k++) {
          const tooth = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.4, 6), white);
          tooth.rotation.x = -Math.PI / 2;
          tooth.position.set(side * (2 + k * w * 0.24), -14 + k * 2.2, 20);
          body.add(tooth);
        }
      }
      for (let k = 0; k < 3; k++)
        ball(2.4, pale, (k - 1) * 5, 9, 33 - Math.abs(k - 1) * 3, [1, 1, 1.7]);
      move = (down) => {
        body.position.z = down * -46;
        body.visible = down < 0.97;
      };
      // The hole it lives in.
      const rim = new THREE.Mesh(new THREE.RingGeometry(w * 1.02, w * 1.2, 32), iron);
      rim.position.z = 0.7;
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(w * 1.04, 32),
        this.material("#0d3a44", 0.2, 0.15),
      );
      water.position.z = 0.5;
      group.add(rim, water);
    }
    mergeStatic(body);
    group.add(body);
    this.add(moving(group));
    this.updaters.push((s) => move(s[part.id] ?? 0));
  }

  private buildDecor(part: PartOf<"decor">): void {
    const [w, l, h] = part.size;
    const group = new THREE.Group();
    const main = this.material(
      part.color,
      part.shape === "saucer" ? (this.look ? 0.25 : 0.7) : part.metal,
      0.35,
    );
    const sculpture = this.sculpture(part.id, part.size);
    if (sculpture) group.add(sculpture);
    else if (part.shape === "box" || part.shape === "model") {
      group.add(new THREE.Mesh(new THREE.BoxGeometry(w, l, h), main));
    } else if (part.shape === "dome") {
      const g = new THREE.SphereGeometry(w / 2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      g.rotateX(Math.PI / 2);
      group.add(new THREE.Mesh(g, main));
    } else if (part.shape === "saucer") {
      const colors = this.look?.colors;
      const under = colors ? this.material(colors.saucerRim, 0.2, 0.35) : main;
      // Turned like a plate: [radius, height], from the middle of the underside to the dome.
      const turn = (profile: [number, number][], material: THREE.Material) => {
        const g = new THREE.LatheGeometry(
          profile.map(([r, z]) => new THREE.Vector2(r * w, z * h)),
          48,
        );
        g.rotateX(Math.PI / 2);
        return new THREE.Mesh(g, material);
      };
      const rim = turn(
        [
          [0.001, 0],
          [0.17, 0.02],
          [0.32, 0.14],
          [0.45, 0.3],
          [0.5, 0.42],
        ],
        under,
      );
      const top = turn(
        [
          [0.5, 0.42],
          [0.47, 0.56],
          [0.4, 0.72],
          [0.31, 0.86],
          [0.23, 0.95],
          [0.18, 1],
        ],
        main,
      );
      main.side = THREE.DoubleSide;
      under.side = THREE.DoubleSide;
      const g = new THREE.SphereGeometry(w * 0.19, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      g.rotateX(Math.PI / 2);
      const glass = this.material(colors?.saucerDome ?? "#58e08d", 0, 0.12);
      glass.emissive = new THREE.Color(colors?.saucerDome ?? "#58e08d").multiplyScalar(0.45);
      const dome = new THREE.Mesh(g, glass);
      dome.position.z = h * 0.96;
      group.add(rim, top, dome);
      if (colors) this.saucerDetails(group, w, h, part.id ?? `${part.pos}`);
    } else if (part.shape === "building") this.tower(group, main, part);
    else if (part.shape === "crab") this.crab(group, main, w);
    else if (part.shape === "lighthouse") this.lighthouse(group, main, w, h);
    else if (part.shape === "boat") this.boat(group, main, w);
    else if (part.shape === "castle") this.castle(group, main, part);
    else if (part.shape === "catapult") this.catapult(group, main, part);
    else if (part.shape === "dragon") this.dragon(group, main, w);
    else if (part.shape === "stairs") this.stairs(group, main, w, l, h);
    else if (part.shape === "kettle") this.kettle(group, main, w, h);
    else if (part.shape === "butler") this.butler(group, main, h);
    else if (part.shape === "shed") this.shed(group, main, w, l, h);
    else if (part.shape === "scarecrow") this.scarecrow(group, main, h);
    else if (part.shape === "bucket") this.bucket(group, main, w, h);
    else if (part.shape === "rex") this.rex(group, main, h, part.shakeWith);
    else if (part.shape === "pedalCar") this.pedalCar(group, main, w, l, h);
    else if (part.shape === "blocks") this.toyBlocks(group, main, w, h);
    else if (part.shape === "babies") this.babies(group, main, h);
    else if (part.shape === "mansion") this.mansion(group, main, w, l, h);
    else if (part.shape === "crypt") this.crypt(group, main, w, l, h);
    else if (part.shape === "chest") this.chest(group, main, w, l, h, part.floors[0]);
    else if (part.shape === "gargoyle") this.gargoyle(group, main, h);
    else if (part.shape === "badger") this.badger(group, main, h);
    else if (part.shape === "mast") this.mast(group, main, w, h);
    else if (part.shape === "hatch") this.hatch(group, main, w);
    else if (part.shape === "wristRadio") this.wristRadio(group, main, w, h);
    else if (part.shape === "sloth") this.sloth(group, main, h);
    else if (part.shape === "wagon") this.wagon(group, main, w, l, h);
    else if (part.shape === "spider") this.spider(group, main, w);
    else if (part.shape === "kite") this.kite(group, main, w);
    else if (part.shape === "head") {
      // Two of them in the same place: one asleep, and one that is wide awake.
      const hair = "#b8963c";
      const calm = moving(new THREE.Group());
      const wild = moving(new THREE.Group());
      const skin = `#${main.color.getHexString()}`;
      grim.head(calm, { skin, hair, eyes: "", jaw: 0, long: true }, h / 26);
      grim.head(
        wild,
        { skin: "#93a184", hair, eyes: "#fff6c0", jaw: 1, long: true, blood: true },
        h / 26,
      );
      mergeStatic(calm);
      mergeStatic(wild);
      group.add(calm, wild);
      const id = part.follows?.id ?? "";
      this.updaters.push((state) => {
        wild.visible = (state[id] ?? 0) > 0;
        calm.visible = !wild.visible;
      });
    } else if (part.shape === "cabin") grim.cabin(group, `#${main.color.getHexString()}`, w, l, h);
    else if (part.shape === "shotgun") grim.shotgun(group, `#${main.color.getHexString()}`, w, l);
    else if (part.shape === "bareTree") grim.bareTree(group, `#${main.color.getHexString()}`, w, h);
    else if (part.shape === "oldCar") grim.oldCar(group, `#${main.color.getHexString()}`, w, l, h);
    else if (part.shape === "openBook") grim.openBook(group, `#${main.color.getHexString()}`, w, l);
    else this.figure(group, main, w, h);
    group.position.set(...part.pos);
    group.rotation.z = (part.turn * Math.PI) / 180;
    mergeStatic(group);
    this.add(group);
    const { follows } = part;
    if (follows) {
      moving(group);
      const aim = (k: number) => ((follows.angles[k] ?? 0) * Math.PI) / 180;
      let angle = aim(0);
      this.updaters.push((s) => {
        angle += (aim(s[follows.id] ?? 0) - angle) * 0.07;
        group.rotation.z = angle;
      });
    }
    const lamp = part.shakeWith;
    if (!lamp) return;
    moving(group);
    this.updaters.push((_, time) => {
      const active = (this.modes.get(lamp) ?? "off") !== "off" && !this.reducedMotion;
      group.position.z = part.pos[2] + (active ? Math.abs(Math.sin(time * 14)) * 7 : 0);
      group.rotation.y = active ? Math.sin(time * 17) * 0.09 : 0;
    });
  }

  /** Portholes, an antenna and running lights round the edge. */
  private saucerDetails(group: THREE.Group, w: number, h: number, id: string): void {
    const colors = this.look?.colors;
    if (!colors) return;
    const line = this.material(colors.saucerRim, 0.2, 0.4);
    const hoop = (r: number, z: number, thick: number) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(w * r, w * thick, 8, 40), line);
      m.position.z = h * z;
      group.add(m);
    };
    hoop(0.198, 0.985, 0.017);
    hoop(0.5, 0.42, 0.014);
    // Portholes, lit from inside.
    const pane = new THREE.MeshBasicMaterial({ color: colors.bulbs });
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * Math.PI * 2;
      const hole = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(w * 0.034, w * 0.009, 6, 16), line);
      hole.add(ring, new THREE.Mesh(new THREE.CircleGeometry(w * 0.032, 14), pane));
      hole.position.set(Math.cos(a) * w * 0.355, Math.sin(a) * w * 0.355, h * 0.83);
      // Lie flat on the sloping hull.
      hole.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 1).normalize(),
      );
      group.add(hole);
    }
    const mast = this.cylinder(w * 0.008, h * 0.35, this.material("#eef2f5", 1, 0.2));
    mast.position.z = h * 0.96 + w * 0.18;
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(w * 0.024, 10, 8),
      new THREE.MeshBasicMaterial({ color: colors.bumperGlow }),
    );
    tip.position.z = h * 1.31 + w * 0.18;
    group.add(mast, tip);
    const count = 16;
    const lights = moving(
      new THREE.InstancedMesh(
        new THREE.SphereGeometry(w * 0.021, 8, 6),
        new THREE.MeshBasicMaterial(),
        count,
      ),
    );
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const place = new THREE.Matrix4();
      place.makeTranslation(Math.cos(a) * w * 0.485, Math.sin(a) * w * 0.485, h * 0.5);
      lights.setMatrixAt(i, place);
    }
    group.add(lights);
    const on = new THREE.Color(colors.bulbs);
    const off = on.clone().multiplyScalar(0.3);
    const start = id.length * 1.7;
    let shown = -1;
    this.updaters.push((_, time) => {
      const step = this.reducedMotion ? 0 : Math.floor(time * 6 + start);
      if (step === shown) return;
      shown = step;
      for (let i = 0; i < count; i++) lights.setColorAt(i, (i + step) % 4 === 0 ? on : off);
      if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    });
  }

  /** A house on legs, so balls can pass under it. Broken floors sink into the one below. */
  private tower(group: THREE.Group, wall: THREE.MeshStandardMaterial, part: PartOf<"decor">): void {
    const [w, l, h] = part.size;
    const count = Math.max(1, part.floors.length);
    const tall = h / count;
    const glass = new THREE.MeshBasicMaterial({ color: "#ffd98a" });
    const dark = this.material("#1c2733", 0.1, 0.5);
    const edge = this.material("#dfe6ea", 0.2, 0.5);
    const floors: THREE.Group[] = [];
    for (let i = 0; i < count; i++) {
      const floor = moving(new THREE.Group());
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, l, tall * 0.9), wall);
      box.position.z = tall * 0.45;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 5, l + 5, tall * 0.14), edge);
      slab.position.z = tall * 0.93;
      floor.add(box, slab);
      for (const [wide, deep, turn] of [
        [w, l, 0],
        [l, w, 1],
      ] as const) {
        const n = Math.max(2, Math.round(wide / 15));
        for (let k = 0; k < n; k++) {
          for (const side of [-1, 1]) {
            const pane = new THREE.Mesh(
              new THREE.BoxGeometry((wide / n) * 0.58, 1, tall * 0.42),
              (k * 7 + i * 3 + turn * 2 + side) % 4 === 0 ? dark : glass,
            );
            const along = ((k + 0.5) / n - 0.5) * wide;
            const out = (deep / 2 + 0.2) * side;
            pane.position.set(turn ? out : along, turn ? along : out, tall * 0.48);
            if (turn) pane.rotation.z = Math.PI / 2;
            floor.add(pane);
          }
        }
      }
      if (i === 0) {
        // Things on the roof: that is what the player sees most of.
        const roof = tall;
        const put = (m: THREE.Mesh, x: number, y: number, z = 0) => {
          m.position.set(x * w, y * l, roof + z);
          floor.add(m);
        };
        const red = this.material(this.look?.colors.flipperBand ?? "#d8372c", 0, 0.5);
        put(this.cylinder(w * 0.27, 1, dark), 0.14, 0.12);
        put(new THREE.Mesh(new THREE.TorusGeometry(w * 0.23, 0.9, 6, 32), edge), 0.14, 0.12, 1.2);
        for (const x of [-0.07, 0.07]) {
          put(new THREE.Mesh(new THREE.BoxGeometry(1.8, w * 0.24, 0.8), edge), 0.14 + x, 0.12, 1.2);
        }
        put(new THREE.Mesh(new THREE.BoxGeometry(w * 0.14, 1.8, 0.8), edge), 0.14, 0.12, 1.2);
        const tank = this.cylinder(w * 0.11, 13, red);
        put(tank, -0.32, 0.3, 5);
        const hat = new THREE.Mesh(new THREE.ConeGeometry(w * 0.13, 6, 16), dark);
        hat.rotation.x = Math.PI / 2;
        put(hat, -0.32, 0.3, 21);
        put(new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, w * 0.16, 7), wall), -0.3, -0.12, 3.5);
        put(new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, w * 0.12, 5), edge), -0.24, -0.36, 2.5);
        put(this.cylinder(0.8, 24, edge), 0.4, -0.36);
      }
      mergeStatic(floor);
      group.add(floor);
      floors.push(floor);
    }
    // Drawn top floor first, like the list of lamps.
    const sunk = floors.map(() => 0);
    this.updaters.push((_, time) => {
      let z = 0;
      for (let i = count - 1; i >= 0; i--) {
        const floor = floors[i] as THREE.Group;
        const gone = (this.modes.get(part.floors[i] ?? "") ?? "off") === "on" ? 1 : 0;
        const s = (sunk[i] as number) + (gone - (sunk[i] as number)) * 0.07;
        sunk[i] = s;
        const falling = this.reducedMotion ? 0 : Math.abs(gone - s);
        floor.position.set(Math.sin(time * 60 + i) * falling * 2, 0, z);
        floor.scale.z = 1 - 0.8 * s;
        floor.rotation.z = s * (i % 2 ? 0.09 : -0.07);
        floor.rotation.y = s * (i % 2 ? 0.05 : -0.04);
        z += tall * (1 - 0.8 * s);
      }
    });
  }

  /** Two pairs of towers with hanging cables along a stretch of a ramp. */
  private suspension(
    points: readonly THREE.Vector3[],
    sideOf: (i: number) => THREE.Vector3,
    [from, to]: readonly [number, number],
    halfWidth: number,
    color: string,
  ): void {
    const n = points.length - 1;
    const a = Math.round(from * n);
    const b = Math.round(to * n);
    const steel = this.material(this.look?.colors.accent ?? color, 0.2, 0.4);
    const wire = this.material("#dbe2e8", 0.8, 0.3);
    const tall = 46;
    const posts = [a + Math.round((b - a) * 0.22), a + Math.round((b - a) * 0.78)] as const;
    const rod = (p: THREE.Vector3, q: THREE.Vector3, r: number, m: THREE.Material) => {
      this.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 1, r, 6), m));
    };
    /** Height of the cable above the deck. */
    const height = (i: number) => {
      const [p, q] = posts;
      if (i <= p) return 4 + (tall - 4) * ((i - a) / Math.max(1, p - a)) ** 1.6;
      if (i >= q) return 4 + (tall - 4) * ((b - i) / Math.max(1, b - q)) ** 1.6;
      const t = ((i - p) / (q - p)) * 2 - 1;
      return 9 + (tall - 9) * t * t;
    };
    for (const side of [-1, 1]) {
      const at = (i: number, up: number) =>
        (points[i] as THREE.Vector3)
          .clone()
          .addScaledVector(sideOf(i), side * (halfWidth + 1))
          .add(new THREE.Vector3(0, 0, up));
      const line: THREE.Vector3[] = [];
      for (let i = a; i <= b; i++) line.push(at(i, height(i)));
      const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), line.length, 1.2, 6);
      this.add(new THREE.Mesh(cable, steel));
      for (let i = a + 2; i < b; i += 2) rod(at(i, 0), at(i, height(i)), 0.45, wire);
      for (const i of posts) {
        rod(at(i, -14), at(i, tall + 5), 2.6, steel);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8), steel);
        cap.position.copy(at(i, tall + 6));
        this.add(cap);
      }
    }
    for (const i of posts) {
      const across = (up: number) => {
        const s = sideOf(i).multiplyScalar(halfWidth + 1);
        const p = (points[i] as THREE.Vector3).clone().add(new THREE.Vector3(0, 0, up));
        rod(p.clone().sub(s), p.clone().add(s), 1.8, steel);
      };
      across(tall - 2);
      across(tall - 14);
    }
  }

  /** Striped tower with a lamp room. Two beams turn slowly at the top. */
  private lighthouse(group: THREE.Group, stripe: THREE.MeshStandardMaterial, w: number, h: number) {
    const white = this.material("#fff6e2", 0, 0.45);
    const dark = this.material("#33404f", 0.3, 0.5);
    const r = (t: number) => w * (0.42 - 0.17 * t);
    for (let i = 0; i < 5; i++) {
      const ring = this.cylinder(r(i / 5), h * 0.15, i % 2 ? white : stripe, r((i + 1) / 5));
      ring.position.z = i * h * 0.15;
      group.add(ring);
    }
    const deck = this.cylinder(w * 0.37, h * 0.035, dark);
    deck.position.z = h * 0.75;
    const lamp = this.cylinder(
      w * 0.17,
      h * 0.12,
      new THREE.MeshBasicMaterial({ color: "#ffe9a0" }),
    );
    lamp.position.z = h * 0.78;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.28, h * 0.12, 20), stripe);
    roof.rotation.x = Math.PI / 2;
    roof.position.z = h * 0.96;
    group.add(deck, lamp, roof);
    const beams = moving(new THREE.Group());
    beams.position.z = h * 0.84;
    const light = new THREE.MeshBasicMaterial({
      color: this.look?.colors.bulbs ?? "#ffe9a0",
      transparent: true,
      opacity: 0.3,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (const turn of [0, Math.PI]) {
      const g = new THREE.ConeGeometry(w * 0.5, w * 3.4, 24, 6, true);
      // Bright at the lamp, gone at the far end.
      const pos = g.getAttribute("position");
      const shade: number[] = [];
      for (let i = 0; i < pos.count; i++) {
        const v = Math.max(0, pos.getY(i) / (w * 3.4) + 0.5) ** 1.8;
        shade.push(v, v, v);
      }
      g.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
      g.translate(0, -w * 1.7, 0);
      const cone = new THREE.Mesh(g, light);
      cone.rotation.z = turn;
      beams.add(cone);
    }
    group.add(beams);
    this.updaters.push((_, time) => {
      beams.rotation.z = this.reducedMotion ? 0.7 : time * 0.7;
    });
  }

  /** A small trawler that rocks a little. */
  /** Four round towers, a wall with an open arch and a keep behind it. The ball rolls in below. */
  private castle(
    group: THREE.Group,
    stone: THREE.MeshStandardMaterial,
    part: PartOf<"decor">,
  ): void {
    const [w, l, h] = part.size;
    const roof = this.material(this.look?.colors.flipperBand ?? "#b3202e", 0, 0.8).clone();
    roof.color.multiplyScalar(0.3);
    stone.map = brickwork();
    stone.needsUpdate = true;
    const dark = this.material("#22262e", 0, 0.7);
    const light = new THREE.MeshBasicMaterial({ color: "#ffd98a" });
    const gold = this.material("#ffcf4a", 0.6, 0.35);
    const block = (
      to: THREE.Group,
      size: [number, number, number],
      at: [number, number, number],
      m: THREE.Material = stone,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), m);
      mesh.position.set(...at);
      to.add(mesh);
    };
    const falling: { group: THREE.Group; lean: number; late: number }[] = [];
    const r = w * 0.13;
    for (const [i, [x, y, tall]] of (
      [
        [-0.5, -0.5, 0.62],
        [0.5, -0.5, 0.62],
        [-0.5, 0.42, 0.78],
        [0.5, 0.42, 0.78],
      ] as const
    ).entries()) {
      const tower = moving(new THREE.Group());
      tower.position.set(x * w, y * l, 0);
      const top = tall * h;
      tower.add(this.cylinder(r, top, stone, r * 0.94));
      const collar = this.cylinder(r * 1.22, 7, stone);
      collar.position.z = top - 4;
      tower.add(collar);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        block(tower, [4, 4, 5], [Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, top + 5]);
      }
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.98, h * 0.24, 20), roof);
      cone.rotation.x = Math.PI / 2;
      cone.position.z = top + h * 0.12 + 3;
      tower.add(cone);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 8), gold);
      knob.position.z = top + h * 0.24 + 4;
      tower.add(knob);
      block(tower, [3.4, 2, 8], [0, -r * 0.96, top * 0.72], light);
      block(tower, [3.4, 2, 8], [0, -r * 0.98, top * 0.42], dark);
      mergeStatic(tower);
      group.add(tower);
      falling.push({ group: tower, lean: x > 0 ? 1 : -1, late: i * 0.12 });
    }
    // Everything from the arch up floats over the lane, so the ball stays in sight.
    const wall = moving(new THREE.Group());
    block(wall, [w * 0.86, 8, h * 0.14], [0, -l * 0.5, 47 + h * 0.07]);
    for (let k = 0; k < 6; k++) {
      block(wall, [w * 0.08, 8, 6], [(k - 2.5) * w * 0.145, -l * 0.5, 50 + h * 0.14]);
    }
    const shield = this.cylinder(7, 2, gold);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(0, -l * 0.5 - 4, 47 + h * 0.08);
    wall.add(shield);
    for (const side of [-1, 1]) {
      block(wall, [6, l * 0.9, h * 0.44], [side * w * 0.47, 0, h * 0.22]);
      for (let k = 0; k < 4; k++) {
        block(wall, [6, 7, 5], [side * w * 0.47, (k - 1.5) * l * 0.2, h * 0.44 + 2]);
      }
    }
    mergeStatic(wall);
    group.add(wall);
    falling.push({ group: wall, lean: 0, late: 0.2 });
    const keep = moving(new THREE.Group());
    block(keep, [w * 0.5, l * 0.3, h * 0.62], [0, l * 0.36, 44 + h * 0.31]);
    block(keep, [w * 0.56, l * 0.34, 5], [0, l * 0.36, 44 + h * 0.62]);
    for (const x of [-0.13, 0.13]) block(keep, [5, 2, 10], [x * w, l * 0.21, 44 + h * 0.4], light);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(w * 0.3, h * 0.36, 4), roof);
    spire.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    spire.position.set(0, l * 0.36, 47 + h * 0.8);
    keep.add(spire);
    mergeStatic(keep);
    group.add(keep);
    falling.push({ group: keep, lean: 0, late: 0.35 });
    const lamp = part.floors[0];
    if (!lamp) return;
    const home = falling.map((f) => f.group.position.z);
    let down = 0;
    let last = 0;
    this.updaters.push((_, time) => {
      const passed = Math.min(0.1, Math.max(0, time - last));
      last = time;
      const goal = (this.modes.get(lamp) ?? "off") !== "off" ? 1.4 : 0;
      down += Math.sign(goal - down) * Math.min(Math.abs(goal - down), passed * 1.1);
      falling.forEach((f, i) => {
        const k = Math.min(1, Math.max(0, down - f.late));
        f.group.position.z = (home[i] ?? 0) - k * k * h * 0.62;
        f.group.rotation.y = this.reducedMotion ? 0 : f.lean * k * 0.24;
      });
    });
  }
  /** A wooden throwing machine. The arm swings while its lamp is on. */
  private catapult(
    group: THREE.Group,
    wood: THREE.MeshStandardMaterial,
    part: PartOf<"decor">,
  ): void {
    const [w, l, h] = part.size;
    const iron = this.material("#3f464f", 0.7, 0.4);
    const box = (
      to: THREE.Group,
      s: [number, number, number],
      p: [number, number, number],
      m: THREE.Material = wood,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...s), m);
      mesh.position.set(...p);
      to.add(mesh);
    };
    for (const side of [-1, 1]) {
      box(group, [4, l, 5], [side * w * 0.42, 0, 5]);
      box(group, [4, 5, h * 0.62], [side * w * 0.42, l * 0.12, h * 0.31]);
      for (const y of [-0.38, 0.38]) {
        const wheel = this.cylinder(h * 0.13, 3, wood);
        wheel.rotation.y = Math.PI / 2;
        wheel.position.set(side * w * 0.5 - (side > 0 ? 0 : 3), y * l, h * 0.13);
        group.add(wheel);
      }
    }
    box(group, [w * 0.9, 5, 5], [0, l * 0.12, h * 0.62], iron);
    const arm = moving(new THREE.Group());
    arm.position.set(0, l * 0.12, h * 0.4);
    box(arm, [4.4, l * 0.9, 4.4], [0, -l * 0.36, 0]);
    const cup = new THREE.Mesh(
      new THREE.SphereGeometry(w * 0.24, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      iron,
    );
    (cup.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    cup.rotation.x = Math.PI / 2;
    cup.position.set(0, -l * 0.8, w * 0.22);
    arm.add(cup);
    mergeStatic(arm);
    group.add(arm);
    const lamp = part.floors[0];
    if (!lamp) return;
    let swing = 0;
    let last = 0;
    this.updaters.push((_, time) => {
      const passed = Math.min(0.1, Math.max(0, time - last));
      last = time;
      const goal = (this.modes.get(lamp) ?? "off") !== "off" ? 1 : 0;
      const step = passed * (goal ? 9 : 1.4);
      swing += Math.sign(goal - swing) * Math.min(Math.abs(goal - swing), step);
      arm.rotation.x = -swing * 1.35;
    });
  }
  /** A flight of stairs on a turntable, with a carpet, banisters and two pictures. */
  private stairs(
    group: THREE.Group,
    wood: THREE.MeshStandardMaterial,
    w: number,
    l: number,
    h: number,
  ): void {
    const carpet = this.material(this.look?.colors.flipperBand ?? "#a3283a", 0, 0.75);
    const gold = this.material("#d9b45a", 0.7, 0.35);
    const pale = this.material("#efe3c8", 0, 0.5);
    const plate = this.cylinder(w * 0.62, 4, gold);
    group.add(plate);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const tall = 6 + ((i + 1) / n) * h * 0.72;
      const y = (i / n - 0.5) * l;
      const step = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, l / n, tall), wood);
      step.position.set(0, y + l / n / 2, tall / 2 + 3);
      const rug = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, l / n + 0.4, 1), carpet);
      rug.position.set(0, y + l / n / 2, tall + 3.6);
      group.add(step, rug);
      for (const side of [-1, 1]) {
        const post = this.cylinder(1.4, h * 0.26, pale);
        post.position.set(side * w * 0.36, y + l / n / 2, tall + 3);
        group.add(post);
      }
    }
    const rise = h * 0.72 * (1 - 1 / n);
    const slope = Math.atan2(rise, l * (1 - 1 / n));
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, Math.hypot(l, rise), 3), gold);
      rail.position.set(side * w * 0.36, 0, 9 + h * 0.72 * 0.57 + h * 0.26);
      rail.rotation.x = slope;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(4, 14, 10), gold);
      knob.position.set(side * w * 0.36, -l / 2, h * 0.44 + 4);
      group.add(rail, knob);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, l * 0.3, h * 0.36), gold);
      frame.position.set(side * w * 0.41, l * 0.2, h * 0.34);
      const face = new THREE.Mesh(new THREE.BoxGeometry(2.8, l * 0.22, h * 0.27), carpet);
      face.position.copy(frame.position);
      group.add(frame, face);
    }
  }
  /** A fat pot with something bubbling in it. */
  private kettle(group: THREE.Group, iron: THREE.MeshStandardMaterial, w: number, h: number): void {
    const profile = [
      [0.001, 0],
      [0.3, 0.02],
      [0.46, 0.22],
      [0.5, 0.45],
      [0.42, 0.72],
      [0.34, 0.84],
      [0.38, 0.92],
      [0.36, 0.95],
      [0.31, 0.88],
    ] as const;
    const g = new THREE.LatheGeometry(
      profile.map(([r, z]) => new THREE.Vector2(r * w, z * h)),
      36,
    );
    g.rotateX(Math.PI / 2);
    iron.side = THREE.DoubleSide;
    group.add(new THREE.Mesh(g, iron));
    const soup = this.material("#8fd14f", 0, 0.2);
    soup.emissive = new THREE.Color("#4d7f1c");
    const top = new THREE.Mesh(new THREE.CircleGeometry(w * 0.32, 28), soup);
    top.position.z = h * 0.86;
    group.add(top);
    for (const [x, y, r] of [
      [0.1, 0.06, 0.07],
      [-0.12, -0.03, 0.05],
      [0.02, -0.16, 0.06],
    ] as const) {
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(r * w, 12, 8), soup);
      bubble.position.set(x * w, y * w, h * 0.87);
      group.add(bubble);
    }
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.TorusGeometry(w * 0.1, w * 0.025, 8, 18), iron);
      ear.rotation.y = Math.PI / 2;
      ear.rotation.z = Math.PI / 2;
      ear.position.set(side * w * 0.45, 0, h * 0.7);
      group.add(ear);
    }
  }
  /** A tall head waiter with a cape, a pale face and a tray. */
  private butler(group: THREE.Group, cape: THREE.MeshStandardMaterial, h: number): void {
    const skin = this.material("#c9d8c0", 0, 0.5);
    const white = this.material("#fbf7ea", 0, 0.45);
    const red = this.material("#b3202e", 0, 0.5);
    const hair = this.material("#14121a", 0.1, 0.3);
    const silver = this.material("#dfe5ea", 1, 0.2);
    const eye = new THREE.MeshBasicMaterial({ color: "#ffe14d" });
    const put = (mesh: THREE.Mesh, x: number, y: number, z: number) => {
      mesh.position.set(x * h, y * h, z * h);
      group.add(mesh);
      return mesh;
    };
    const ball = (r: number, m: THREE.Material) =>
      new THREE.Mesh(new THREE.SphereGeometry(r * h, 20, 14), m);
    put(this.cylinder(0.24 * h, 0.62 * h, cape, 0.1 * h), 0, 0, 0);
    put(ball(0.13, cape), 0, 0, 0.6).scale.set(1.35, 0.85, 0.8);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.13 * h, 0.05 * h, 0.26 * h), white), 0, -0.13, 0.47);
    for (const side of [-1, 1]) {
      const wing = put(
        new THREE.Mesh(new THREE.ConeGeometry(0.035 * h, 0.09 * h, 8), red),
        0,
        0,
        0,
      );
      wing.rotation.z = (side * Math.PI) / 2;
      wing.position.set(side * 0.045 * h, -0.13 * h, 0.63 * h);
      const collar = put(
        new THREE.Mesh(new THREE.ConeGeometry(0.1 * h, 0.24 * h, 4), red),
        side * 0.13,
        0.05,
        0.72,
      );
      collar.rotation.x = Math.PI / 2;
      collar.scale.y = 1;
      put(ball(0.022, eye), side * 0.045, -0.115, 0.815);
      const ear = put(
        new THREE.Mesh(new THREE.ConeGeometry(0.03 * h, 0.1 * h, 8), skin),
        side * 0.125,
        0,
        0.82,
      );
      ear.rotation.x = Math.PI / 2;
      ear.rotation.y = side * -0.5;
      const fang = put(
        new THREE.Mesh(new THREE.ConeGeometry(0.01 * h, 0.035 * h, 6), white),
        side * 0.022,
        -0.118,
        0.735,
      );
      fang.rotation.x = -Math.PI / 2;
    }
    put(ball(0.125, skin), 0, 0, 0.79).scale.z = 1.15;
    put(ball(0.13, hair), 0, 0.02, 0.83).scale.set(1.02, 1, 1.02);
    put(ball(0.02, skin), 0, -0.13, 0.78);
    const arm = new THREE.CatmullRomCurve3(
      [
        [0.12, 0, 0.58],
        [0.24, -0.1, 0.5],
        [0.2, -0.26, 0.56],
      ].map(([x = 0, y = 0, z = 0]) => new THREE.Vector3(x * h, y * h, z * h)),
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(arm, 12, 0.045 * h, 10), cape));
    put(ball(0.045, white), 0.2, -0.28, 0.58);
    put(this.cylinder(0.15 * h, 0.015 * h, silver), 0.2, -0.3, 0.62);
    const lid = new THREE.SphereGeometry(0.11 * h, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    lid.rotateX(Math.PI / 2);
    put(new THREE.Mesh(lid, silver), 0.2, -0.3, 0.63);
    put(ball(0.018, silver), 0.2, -0.3, 0.75);
  }
  /** Sits with spread wings and looks down at the ramp. */
  private dragon(group: THREE.Group, skin: THREE.MeshStandardMaterial, w: number): void {
    const belly = this.material("#ffd27a", 0, 0.5);
    const horn = this.material("#fff2d0", 0, 0.4);
    const dark = this.material("#1a0d10", 0, 0.4);
    const eye = this.material("#ffe14d", 0, 0.25);
    const ball = (r: number, m: THREE.Material, x: number, y: number, z: number, s = [1, 1, 1]) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r * w, 20, 14), m);
      mesh.position.set(x * w, y * w, z * w);
      mesh.scale.set(s[0] ?? 1, s[1] ?? 1, s[2] ?? 1);
      group.add(mesh);
    };
    const tube = (points: [number, number, number][], r: number, m: THREE.Material = skin) => {
      const curve = new THREE.CatmullRomCurve3(
        points.map(([x, y, z]) => new THREE.Vector3(x * w, y * w, z * w)),
      );
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, r * w, 10), m));
    };
    ball(0.2, skin, 0, 0.05, 0.22, [1, 1.05, 1.15]);
    ball(0.16, belly, 0, -0.04, 0.2, [0.95, 0.95, 1.15]);
    tube(
      [
        [0, 0, 0.36],
        [0, -0.05, 0.5],
        [0, -0.16, 0.56],
        [0, -0.24, 0.54],
      ],
      0.085,
    );
    ball(0.13, skin, 0, -0.28, 0.55, [1, 1.1, 0.85]);
    ball(0.1, skin, 0, -0.42, 0.51, [1, 1.35, 0.6]);
    ball(0.08, belly, 0, -0.38, 0.47, [1, 1.3, 0.45]);
    for (const side of [-1, 1]) {
      ball(0.042, eye, side * 0.075, -0.34, 0.63);
      ball(0.02, dark, side * 0.078, -0.377, 0.637);
      ball(0.015, dark, side * 0.04, -0.54, 0.54);
      tube(
        [
          [side * 0.07, -0.22, 0.64],
          [side * 0.11, -0.15, 0.73],
          [side * 0.1, -0.08, 0.79],
        ],
        0.02,
        horn,
      );
      tube(
        [
          [side * 0.15, 0, 0.1],
          [side * 0.22, -0.12, 0.06],
          [side * 0.18, -0.22, 0.03],
        ],
        0.05,
      );
      // Wing: a skin between three fingers.
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(side * 0.2, 0.42, side * 0.62, 0.42);
      shape.quadraticCurveTo(side * 0.5, 0.26, side * 0.56, 0.1);
      shape.quadraticCurveTo(side * 0.42, 0.14, side * 0.36, -0.04);
      shape.quadraticCurveTo(side * 0.24, 0.06, side * 0.12, -0.08);
      const wing = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false, curveSegments: 8 }),
        skin,
      );
      wing.scale.setScalar(w);
      wing.rotation.x = Math.PI / 2.7;
      wing.position.set(side * 0.13 * w, 0.1 * w, 0.32 * w);
      skin.side = THREE.DoubleSide;
      group.add(wing);
    }
    tube(
      [
        [0, 0.2, 0.12],
        [0.16, 0.34, 0.06],
        [0.34, 0.3, 0.05],
        [0.42, 0.16, 0.08],
      ],
      0.045,
    );
    for (let k = 0; k < 4; k++)
      ball(0.03, horn, 0, 0.02 + k * 0.06, 0.45 - k * 0.055, [0.7, 1, 1.6]);
  }

  private boat(group: THREE.Group, hull: THREE.MeshStandardMaterial, w: number): void {
    const shape = new THREE.Shape();
    shape.moveTo(-w * 0.5, -w * 0.16);
    shape.lineTo(w * 0.18, -w * 0.18);
    shape.quadraticCurveTo(w * 0.42, -w * 0.12, w * 0.55, 0);
    shape.quadraticCurveTo(w * 0.42, w * 0.12, w * 0.18, w * 0.18);
    shape.lineTo(-w * 0.5, w * 0.16);
    const white = this.material("#fdf6e6", 0, 0.45);
    const rocking = moving(new THREE.Group());
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: w * 0.17,
        bevelEnabled: true,
        bevelSize: w * 0.03,
        bevelThickness: w * 0.03,
        bevelSegments: 2,
      }),
      hull,
    );
    const deck = new THREE.Mesh(new THREE.ShapeGeometry(shape), this.material("#a8743f", 0, 0.7));
    deck.position.z = w * 0.205;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.26, w * 0.22, w * 0.2), white);
    cabin.position.set(-w * 0.16, 0, w * 0.3);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, w * 0.27, w * 0.04), hull);
    roof.position.set(-w * 0.16, 0, w * 0.42);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.27, w * 0.17, w * 0.08),
      new THREE.MeshBasicMaterial({ color: "#ffe9a0" }),
    );
    glass.position.set(-w * 0.16, 0, w * 0.33);
    const funnel = this.cylinder(w * 0.05, w * 0.18, this.material("#33404f", 0.2, 0.5));
    funnel.position.set(-w * 0.36, 0, w * 0.2);
    const mast = this.cylinder(w * 0.015, w * 0.5, this.material("#e8dcc0", 0, 0.6));
    mast.position.set(w * 0.14, 0, w * 0.2);
    rocking.add(body, deck, cabin, roof, glass, funnel, mast);
    mergeStatic(rocking);
    group.add(rocking);
    const start = w * 1.3;
    this.updaters.push((_, time) => {
      if (this.reducedMotion) return;
      rocking.rotation.x = Math.sin(time * 1.3 + start) * 0.09;
      rocking.rotation.y = Math.sin(time * 0.9 + start) * 0.05;
    });
  }

  /** A giant crab: wide shell, two claws in the air, six legs, eyes on stalks. */
  private crab(group: THREE.Group, shell: THREE.MeshStandardMaterial, w: number): void {
    const machine = shell.metalness > 0.3;
    const pale = this.material(machine ? "#6f7c88" : "#ffd9a8", machine ? 0.6 : 0, 0.45);
    const eye = machine
      ? new THREE.MeshBasicMaterial({ color: "#ff3b2e" })
      : this.material("#fff6d8", 0, 0.25);
    const dark = this.material("#1d1016", 0, 0.4);
    const ball = (r: number, m: THREE.Material, x: number, y: number, z: number, s = [1, 1, 1]) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r * w, 22, 14), m);
      mesh.position.set(x * w, y * w, z * w);
      mesh.scale.set(s[0] ?? 1, s[1] ?? 1, s[2] ?? 1);
      group.add(mesh);
    };
    const limb = (points: [number, number, number][], r: number, m: THREE.Material = shell) => {
      const curve = new THREE.CatmullRomCurve3(
        points.map(([x, y, z]) => new THREE.Vector3(x * w, y * w, z * w)),
      );
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, r * w, 8), m));
    };
    ball(0.3, shell, 0, 0, 0.3, [1.25, 0.95, 0.75]);
    ball(0.27, pale, 0, -0.05, 0.25, [1.2, 0.95, 0.6]);
    for (const [x, y, r] of [
      [0, 0.03, 0.05],
      [-0.16, 0.02, 0.04],
      [0.16, 0.02, 0.04],
      [-0.08, 0.13, 0.03],
      [0.09, 0.12, 0.03],
    ] as const)
      ball(r, pale, x, y, 0.5 - Math.abs(x) * 0.25);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const y = 0.14 - k * 0.12;
        limb(
          [
            [side * 0.28, y, 0.26],
            [side * 0.5, y + 0.05 - k * 0.05, 0.34],
            [side * 0.6, y + 0.04 - k * 0.08, 0.02],
          ],
          0.03,
        );
      }
      limb(
        [
          [side * 0.28, -0.12, 0.3],
          [side * 0.5, -0.24, 0.38],
          [side * 0.44, -0.34, 0.62],
        ],
        0.045,
      );
      // The claw: a thick half and a thin half with a gap between them.
      limb(
        [
          [side * 0.44, -0.34, 0.6],
          [side * 0.6, -0.36, 0.78],
          [side * 0.5, -0.37, 1],
        ],
        0.075,
      );
      limb(
        [
          [side * 0.42, -0.34, 0.62],
          [side * 0.36, -0.36, 0.78],
          [side * 0.43, -0.37, 0.96],
        ],
        0.045,
        pale,
      );
      limb(
        [
          [side * 0.1, -0.18, 0.44],
          [side * 0.12, -0.2, 0.6],
        ],
        0.022,
      );
      ball(0.06, eye, side * 0.12, -0.2, 0.64);
      ball(0.028, dark, side * 0.12, -0.245, 0.665);
    }
  }

  /** A little creature: round body, arms in the air, wide grin, eyes on stalks. */
  private figure(group: THREE.Group, skin: THREE.MeshStandardMaterial, w: number, h: number): void {
    const ball = (r: number, material: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), material);
      m.position.set(x, y, z);
      group.add(m);
      return m;
    };
    const body = ball(w * 0.42, skin, 0, 0, h * 0.4);
    body.scale.z = h / w / 1.35;
    const limb = (from: THREE.Vector3, to: THREE.Vector3, r: number) => {
      const g = new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, r, 8);
      group.add(new THREE.Mesh(g, skin));
    };
    const white = this.material("#fff6d8", 0, 0.25);
    const dark = this.material("#2a0d16", 0, 0.5);
    const iris = this.material(this.look?.colors.saucerRim ?? "#c0392b", 0, 0.3);
    const mouth = ball(w * 0.26, dark, 0, -w * 0.24, h * 0.44);
    mouth.scale.set(1, 0.7, 0.5);
    for (const x of [-0.15, -0.05, 0.05, 0.15]) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(w * 0.045, w * 0.11, 6), white);
      tooth.rotation.x = -Math.PI / 2;
      tooth.position.set(x * w, -w * 0.4, h * 0.47);
      group.add(tooth);
    }
    for (const side of [-1, 1]) {
      limb(
        new THREE.Vector3(side * w * 0.3, 0, h * 0.4),
        new THREE.Vector3(side * w * 0.58, -w * 0.05, h * 0.72),
        w * 0.075,
      );
      for (const f of [-1, 0, 1]) {
        ball(w * 0.07, skin, side * w * 0.6 + f * w * 0.075, -w * 0.05, h * (f === 0 ? 0.8 : 0.77));
      }
      const top = h * (side < 0 ? 1.02 : 1.1);
      limb(
        new THREE.Vector3(side * w * 0.12, 0, h * 0.68),
        new THREE.Vector3(side * w * 0.21, 0, top),
        w * 0.055,
      );
      ball(w * 0.17, white, side * w * 0.21, 0, top);
      // They look up at the player.
      ball(w * 0.095, iris, side * w * 0.21, -w * 0.08, top + w * 0.062);
      ball(w * 0.05, dark, side * w * 0.21, -w * 0.13, top + w * 0.095);
    }
  }

  private buildLamp(lamp: TableData["lamps"][number]): void {
    const shape = new THREE.Shape();
    lampOutline(
      {
        beginPath: () => {},
        closePath: () => shape.closePath(),
        moveTo: (x, y) => shape.moveTo(x, y),
        lineTo: (x, y) => shape.lineTo(x, y),
        arc: (x, y, r, a, b) => shape.absarc(x, y, r, a, b, false),
      },
      lamp.shape,
      lamp.size,
    );
    const on = new THREE.Color(lamp.color);
    const off = on.clone().multiplyScalar(0.16);
    const mesh = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 24),
      new THREE.MeshBasicMaterial({ color: off.clone(), toneMapped: false }),
    );
    mesh.position.set(lamp.pos[0], lamp.pos[1], 0.5);
    mesh.rotation.z = (-lamp.angle * Math.PI) / 180;
    this.here.add(moving(mesh));
    if (lamp.label) {
      const size = lamp.size * 2.5;
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size / 2),
        new THREE.MeshBasicMaterial({ map: labelTexture(lamp.label), transparent: true }),
      );
      label.position.set(lamp.pos[0], lamp.pos[1], 0.8);
      label.rotation.z = (-lamp.angle * Math.PI) / 180;
      this.here.add(label);
    }
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glow,
        color: on,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    glow.position.set(lamp.pos[0], lamp.pos[1], 7);
    glow.scale.setScalar(lamp.size * 6);
    this.here.add(glow);
    this.lamps.set(lamp.id, { mesh, glow, on, off, level: 0 });
  }

  // ---------------------------------------------------------------- running

  setLamp(id: string, mode: LampMode): void {
    this.modes.set(id, mode);
  }
  /** General light over the table: 1 normal, 0 dark. Lamps keep shining. */
  setLights(level: number): void {
    this.lights = level;
  }
  private dim(time: number): void {
    const passed = Math.min(0.1, Math.max(0, time - this.lastTime));
    this.lastTime = time;
    // Slower with reduced motion, so short flashes never show.
    const speed = this.reducedMotion ? 1.5 : 14;
    this.brightness += (this.lights - this.brightness) * Math.min(1, passed * speed);
    this.renderer.toneMappingExposure = (this.look?.light.exposure ?? 1.05) * this.brightness;
    this.backdrop?.color.setScalar(this.brightness ** 1.4);
    // The ball must be easy to follow in the dark.
    this.ballMaterial.envMapIntensity = 2.6 / Math.max(0.2, this.brightness) ** 0.9;
  }
  bump(amount: number): void {
    if (!this.reducedMotion) this.shake = Math.min(1, this.shake + amount);
  }
  setCamera(mode: CameraMode): void {
    this.mode = mode;
    this.resize();
  }
  resize(): void {
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const L = this.table.playfield.length / 100;
    // Move back until the whole width fits, also on a narrow phone.
    const wide = Math.max(1, this.table.playfield.width / 514);
    const fit = Math.max(this.look?.art.back ? 1.09 : 1, (0.66 / this.camera.aspect) * wide);
    if (this.mode === "top") {
      this.camera.position.set(0, L * 1.62 * fit, 0.01);
      this.camera.lookAt(0, 0, 0);
    } else if (this.mode === "low") {
      this.camera.position.set(0, L * 0.5 * fit, L * 0.98 * fit);
      this.camera.lookAt(0, 0, -L * 0.03);
    } else {
      this.camera.position.set(0, L * 1.12 * fit, L * 0.98 * fit);
      this.camera.lookAt(0, 0, L * 0.02);
    }
    // Slide the picture down so the score display does not cover the table.
    // A picture behind the table needs more room.
    const room = this.look?.art.back ? 0.125 : 0.075;
    this.camera.setViewOffset(w, h, 0, -Math.min(h * room, w * 0.3), w, h);
    this.camera.updateProjectionMatrix();
  }

  render({ parts, balls }: SimSnapshot, time: number): void {
    this.dim(time);
    for (const update of this.updaters) update(parts, time);
    const seen = new Set<number>();
    for (const ball of balls) {
      seen.add(ball.id);
      let mesh = this.balls.get(ball.id);
      if (!mesh) {
        mesh = new THREE.Mesh(this.ballGeometry, this.ballMaterial);
        mesh.castShadow = true;
        this.root.add(mesh);
        this.balls.set(ball.id, mesh);
      }
      mesh.visible = !ball.hidden;
      mesh.position.set(ball.x, ball.y, ball.z);
    }
    for (const [id, mesh] of this.balls) {
      if (seen.has(id)) continue;
      this.root.remove(mesh);
      this.balls.delete(id);
    }
    for (const [id, lamp] of this.lamps) {
      const mode = this.modes.get(id) ?? "off";
      const period = this.reducedMotion ? 1.4 : mode === "fast" ? 0.18 : 0.6;
      const goal = mode === "off" ? 0 : mode === "on" ? 1 : time % period < period / 2 ? 1 : 0;
      lamp.level += (goal - lamp.level) * 0.4;
      lamp.mesh.material.color
        .copy(lamp.off)
        .multiplyScalar(this.brightness)
        .lerp(lamp.on, lamp.level);
      // Lit lamps keep their glow when the table goes dark.
      lamp.glow.material.color.copy(lamp.on).multiplyScalar(1 / Math.max(0.1, this.brightness));
      lamp.glow.material.opacity = lamp.level * (this.look?.light.lamps ?? 0.6);
      lamp.glow.visible = lamp.level > 0.02;
    }
    this.shake *= 0.86;
    this.scene.position.set(
      Math.sin(time * 91) * this.shake * 0.06,
      0,
      Math.cos(time * 77) * this.shake * 0.06,
    );
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          (m as THREE.MeshStandardMaterial).map?.dispose();
          m.dispose();
        }
      }
    });
    this.ballGeometry.dispose();
    this.ballMaterial.dispose();
    this.environment.dispose();
    for (const picture of this.pictures.values()) picture.dispose();
    for (const rings of this.rings.values()) rings.dispose();
    this.renderer.dispose();
  }
}

/** The table with a look's colours filled in. The original is left alone. */
function painted(table: TableData, look: TableLook): TableData {
  const c = look.colors;
  return {
    ...table,
    theme: {
      ...table.theme,
      cabinet: c.cabinet,
      wall: c.metal,
      accent: c.accent,
      rubber: c.rubber,
      flipper: c.flipper,
    },
    parts: table.parts.map((part) => {
      const color = part.id ? look.parts?.[part.id] : undefined;
      return color && "color" in part ? { ...part, color } : part;
    }),
    lamps: table.lamps.map((lamp) => ({ ...lamp, color: look.lamps?.[lamp.id] ?? lamp.color })),
  };
}
