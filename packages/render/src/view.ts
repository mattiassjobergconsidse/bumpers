import type { LampMode, Part, PartOf, SimSnapshot, TableData } from "@bumpers/format";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { glowTexture, labelTexture, lampOutline, playfieldTexture } from "./art";

export type CameraMode = "player" | "top" | "low";

interface LampVisual {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  glow: THREE.Sprite;
  on: THREE.Color;
  off: THREE.Color;
  level: number;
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
  private readonly table: TableData;
  private readonly balls = new Map<number, THREE.Mesh>();
  private readonly ballGeometry: THREE.SphereGeometry;
  private readonly ballMaterial: THREE.MeshStandardMaterial;
  private readonly lamps = new Map<string, LampVisual>();
  private readonly modes = new Map<string, LampMode>();
  private readonly updaters: ((parts: Record<string, number>, time: number) => void)[] = [];
  private readonly glow = glowTexture();
  private readonly environment: THREE.Texture;
  private mode: CameraMode = "player";
  private shake = 0;
  reducedMotion = false;

  constructor(canvas: HTMLCanvasElement, table: TableData, highQuality = true) {
    this.table = table;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio, highQuality ? 2 : 1.25));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = highQuality;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color("#07090c");
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = 0.34;

    const { width, length } = table.playfield;
    this.root.rotation.x = -Math.PI / 2;
    this.root.scale.setScalar(0.01);
    this.root.position.set(-width / 200, 0, length / 200);
    this.scene.add(this.root);

    const key = new THREE.DirectionalLight("#fff2dd", 1.55);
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
    for (const part of table.parts) this.build(part);
    for (const lamp of table.lamps) this.buildLamp(lamp);
    this.resize();
  }

  // ---------------------------------------------------------------- building

  private material(color: string, metalness = 0, roughness = 0.55): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness });
  }
  private add<T extends THREE.Object3D>(object: T, shadow = true): T {
    if (shadow) {
      object.traverse((o) => {
        o.castShadow = true;
        o.receiveShadow = true;
      });
    }
    this.root.add(object);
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
    if (material === "wood") return this.material("#6b4a30", 0, 0.6);
    if (material === "plastic") return this.material(t.accent, 0, 0.35);
    return this.material(t.wall, 0.85, 0.3);
  }

  private buildCabinet(): void {
    const { width, length } = this.table.playfield;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(width, length),
      new THREE.MeshStandardMaterial({
        map: playfieldTexture(this.table),
        roughness: 0.32,
        metalness: 0,
        envMapIntensity: 0.7,
      }),
    );
    floor.position.set(width / 2, length / 2, 0);
    floor.receiveShadow = true;
    this.root.add(floor);
    const side = this.material(this.table.theme.cabinet, 0.35, 0.5);
    side.color.multiplyScalar(0.6);
    const box = (x: number, y: number, w: number, l: number, h: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, h + 40), side);
      m.position.set(x, y, h / 2 - 20);
      this.add(m);
    };
    box(-8, length / 2, 16, length + 32, 80);
    box(width + 8, length / 2, 16, length + 32, 80);
    box(width / 2, length + 8, width, 16, 130);
    box(width / 2, -8, width, 16, 36);
    const apron = new THREE.Shape();
    const cut = this.table.parts.find((p) => p.type === "drain");
    const top = cut?.type === "drain" ? cut.y - 6 : 40;
    apron.moveTo(0, 0);
    apron.lineTo(474, 0);
    apron.lineTo(474, top);
    apron.lineTo(0, top);
    const g = new THREE.ExtrudeGeometry(apron, { depth: 34, bevelEnabled: false });
    this.add(new THREE.Mesh(g, this.material("#14171b", 0.2, 0.5)));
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
        const shape = new THREE.Shape();
        shape.moveTo(...part.a);
        shape.lineTo(...part.b);
        shape.lineTo(...part.c);
        const g = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false });
        const plate = new THREE.Mesh(g, this.material(theme.accent, 0, 0.35));
        plate.position.z = 30;
        this.add(plate);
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
        this.add(face);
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
        this.add(m);
        this.updaters.push((s) => {
          const v = s[part.id] ?? 0;
          m.position.z = part.type === "dropTarget" ? -32 * v : 0;
          m.scale.z = part.type === "target" ? 1 - 0.08 * v : 1;
        });
        return;
      }
      case "targetBank": {
        const group = new THREE.Group();
        const n = part.switches.length;
        const at = (f: number): [number, number] => [
          part.a[0] + (part.b[0] - part.a[0]) * f,
          part.a[1] + (part.b[1] - part.a[1]) * f,
        ];
        for (let i = 0; i < n; i++) {
          const m = this.material(part.color ?? "#ffffff", 0, 0.3);
          group.add(this.bar(at((i + 0.06) / n), at((i + 0.88) / n), 3, 31, m));
        }
        this.add(group);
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
        const m = this.bar(part.a, part.b, 0.9, 22, this.material("#e6ebef", 1, 0.25));
        m.material = new THREE.MeshStandardMaterial({
          color: "#e6ebef",
          metalness: 1,
          roughness: 0.3,
          transparent: true,
          opacity: 0.45,
        });
        this.add(m, false);
        this.updaters.push((s) => {
          m.position.z = 30 * (s[part.id] ?? 0);
        });
        return;
      }
      case "spinner": {
        const l = Math.hypot(part.b[0] - part.a[0], part.b[1] - part.a[1]);
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(l - 6, 1.5, 24),
          this.material(theme.accent, 0.3, 0.4),
        );
        const holder = new THREE.Group();
        holder.position.set((part.a[0] + part.b[0]) / 2, (part.a[1] + part.b[1]) / 2, 32);
        holder.rotation.z = Math.atan2(part.b[1] - part.a[1], part.b[0] - part.a[0]);
        holder.add(m);
        this.add(holder);
        this.updaters.push((s) => {
          m.rotation.x = (s[part.id] ?? 0) * Math.PI;
        });
        return;
      }
      case "ramp":
        this.buildRamp(part);
        return;
      case "plunger": {
        const rod = this.cylinder(7, 26, this.material("#d9dee3", 1, 0.2));
        rod.rotation.x = -Math.PI / 2;
        rod.position.set(part.pos[0], part.pos[1] - 42, 14);
        this.add(rod);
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
      this.material("#d8372c", 0, 0.75),
    );
    rubber.position.z = 9;
    group.add(bat, rubber);
    group.position.set(part.pos[0], part.pos[1], 0);
    this.add(group);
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
    const capMaterial = this.material("#d92f2f", 0, 0.3);
    capMaterial.emissive = new THREE.Color("#ff3b2e");
    const cap = this.cylinder(part.radius * 1.15, 9, capMaterial, part.radius * 0.8);
    cap.position.z = 40;
    group.add(body, ring, cap);
    group.position.set(part.pos[0], part.pos[1], 0);
    this.add(group);
    this.updaters.push((s) => {
      const v = s[part.id] ?? 0;
      ring.position.z = 30 - 20 * v;
      capMaterial.emissiveIntensity = 0.12 + 1.9 * v;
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
    const strip = (offsetA: number, zA: number, offsetB: number, zB: number, opacity: number) => {
      const pos: number[] = [];
      const index: number[] = [];
      for (let i = 0; i <= split; i++) {
        const p = points[i] as THREE.Vector3;
        const s = sideOf(i);
        pos.push(p.x + s.x * offsetA, p.y + s.y * offsetA, p.z + zA);
        pos.push(p.x + s.x * offsetB, p.y + s.y * offsetB, p.z + zB);
        if (i < split) {
          const k = i * 2;
          index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(index);
      g.computeVertexNormals();
      const m = new THREE.MeshStandardMaterial({
        color,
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
    strip(-w, 0.8, w, 0.8, 0.42);
    strip(-w, 0, -w, 22, 0.3);
    strip(w, 0, w, 22, 0.3);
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
      this.root.add(m);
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
      this.root.add(hoop);
    }
  }

  private buildDecor(part: PartOf<"decor">): void {
    const [w, l, h] = part.size;
    const group = new THREE.Group();
    const main = this.material(part.color, part.shape === "saucer" ? 0.7 : 0.05, 0.35);
    if (part.shape === "box") {
      group.add(new THREE.Mesh(new THREE.BoxGeometry(w, l, h), main));
    } else if (part.shape === "dome") {
      const g = new THREE.SphereGeometry(w / 2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      g.rotateX(Math.PI / 2);
      group.add(new THREE.Mesh(g, main));
    } else if (part.shape === "saucer") {
      const rim = this.cylinder(w * 0.32, h * 0.35, main, w / 2);
      const top = this.cylinder(w / 2, h * 0.4, main, w * 0.2);
      top.position.z = h * 0.35;
      const g = new THREE.SphereGeometry(w * 0.19, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      g.rotateX(Math.PI / 2);
      const glass = this.material("#58e08d", 0, 0.15);
      glass.emissive = new THREE.Color("#2fae62");
      const dome = new THREE.Mesh(g, glass);
      dome.position.z = h * 0.7;
      group.add(rim, top, dome);
    } else {
      // A plain little creature: egg-shaped body, two eyes on stalks.
      const body = new THREE.Mesh(new THREE.SphereGeometry(w * 0.42, 18, 14), main);
      body.scale.z = h / w / 1.2;
      body.position.z = h * 0.4;
      group.add(body);
      for (const side of [-1, 1]) {
        const stalk = this.cylinder(1.4, h * 0.35, main);
        stalk.position.set(side * w * 0.2, 0, h * 0.72);
        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(w * 0.15, 12, 10),
          this.material("#fff7c9", 0, 0.2),
        );
        eye.position.set(side * w * 0.2, 0, h * 1.08);
        group.add(stalk, eye);
      }
    }
    group.position.set(...part.pos);
    this.add(group);
    const lamp = part.shakeWith;
    if (!lamp) return;
    this.updaters.push((_, time) => {
      const active = (this.modes.get(lamp) ?? "off") !== "off" && !this.reducedMotion;
      group.position.z = part.pos[2] + (active ? Math.abs(Math.sin(time * 14)) * 7 : 0);
      group.rotation.y = active ? Math.sin(time * 17) * 0.09 : 0;
    });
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
    this.root.add(mesh);
    if (lamp.label) {
      const size = lamp.size * 2.5;
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size / 2),
        new THREE.MeshBasicMaterial({ map: labelTexture(lamp.label), transparent: true }),
      );
      label.position.set(lamp.pos[0], lamp.pos[1], 0.8);
      this.root.add(label);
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
    this.root.add(glow);
    this.lamps.set(lamp.id, { mesh, glow, on, off, level: 0 });
  }

  // ---------------------------------------------------------------- running

  setLamp(id: string, mode: LampMode): void {
    this.modes.set(id, mode);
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
    const fit = Math.max(1, 0.62 / this.camera.aspect);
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
    this.camera.setViewOffset(w, h, 0, -Math.min(h * 0.075, 90), w, h);
    this.camera.updateProjectionMatrix();
  }

  render({ parts, balls }: SimSnapshot, time: number): void {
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
      lamp.mesh.material.color.copy(lamp.off).lerp(lamp.on, lamp.level);
      lamp.glow.material.opacity = lamp.level * 0.6;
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
    this.renderer.dispose();
  }
}
