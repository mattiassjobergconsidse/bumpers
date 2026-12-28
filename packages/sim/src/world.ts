import {
  type Command,
  type InputEdge,
  type Material,
  type PartOf,
  type Physics,
  physicsSchema,
  type SimEvent,
  type SimSnapshot,
  type TableData,
} from "@bumpers/format";
import { RampPath } from "./rampPath";
import { cos, Rng, rad, sin } from "./simMath";

/** Simulation steps per second. A constant: changing it changes the feel. */
export const STEPS_PER_SECOND = 1000;
export const steps = (ms: number): number => Math.round((ms * STEPS_PER_SECOND) / 1000);
const DT = 1 / STEPS_PER_SECOND;
const G = 9.81;
/** Below the ball radius per step, so a ball can never jump through a wall. */
/** Height of the glass, in metres. */
const GLASS = 0.13;
const MAX_SPEED = 9;

export interface Ball {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Spin, rad/s. */
  wx: number;
  wy: number;
  wz: number;
  onRamp: { ramp: string; s: number; u: number; vs: number; vu: number } | null;
  heldBy: string | null;
  /** Kicker that just threw the ball out; ignored until the ball has left it. */
  leaving: string | null;
}

interface Collider {
  kind: "segment" | "arc";
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** Arc: radius and unit vectors of its middle; `spread` = cosine of half its angle. */
  arcR: number;
  mx: number;
  my: number;
  spread: number;
  r: number;
  /** Height of the floor it stands on, and of its upper edge. */
  base: number;
  top: number;
  material: Material;
  enabled: boolean;
  /** One-way: balls moving this way pass. */
  passX: number;
  passY: number;
  oneWay: boolean;
  onHit: ((ball: Ball, speed: number, nx: number, ny: number) => void) | null;
}

interface FlipperState {
  part: PartOf<"flipper">;
  /** Travel from rest, radians. */
  travel: number;
  speed: number;
  stroke: number;
  pressed: boolean;
}

const mm = (v: number) => v / 1000;

export class World {
  readonly table: TableData;
  physics: Physics;
  balls: Ball[] = [];
  step = 0;
  readonly rng: Rng;
  readonly ramps = new Map<string, RampPath>();

  private readonly R: number;
  private readonly mass: number;
  private readonly colliders: Collider[] = [];
  private readonly flippers: FlipperState[] = [];
  private readonly rampParts: PartOf<"ramp">[] = [];
  private readonly kickers: { part: PartOf<"kicker">; enabled: boolean }[] = [];
  /** Locked balls in each kicker, and those on their way out. */
  private readonly stored = new Map<string, number>();
  private releases: { part: PartOf<"kicker">; left: number; at: number }[] = [];
  private readonly rollovers: { part: PartOf<"rollover">; closed: boolean }[] = [];
  private readonly banks: {
    part: PartOf<"targetBank">;
    colliders: Collider[];
    down: number;
    goal: number;
  }[] = [];
  private readonly drops: { part: PartOf<"dropTarget">; collider: Collider; down: boolean }[] = [];
  private readonly gates = new Map<string, Collider>();
  private readonly targets = new Map<string, Collider>();
  private readonly diverters = new Map<string, boolean>();
  /** Which way the end of a ramp is turned. */
  private readonly turns = new Map<string, number>();
  private readonly decks: { id: string; z: number; outline: [number, number][] }[] = [];
  private readonly captives: {
    part: PartOf<"captiveBall">;
    out: number;
    speed: number;
  }[] = [];
  private readonly spinners: {
    part: PartOf<"spinner">;
    rate: number;
    turn: number;
    /** 1 = hangs above the ball. */
    up: number;
    goal: number;
  }[] = [];
  private readonly roamers: {
    part: PartOf<"roamer">;
    collider: Collider;
    /** Length of each stretch of the groove, in metres. */
    lengths: number[];
    at: number;
    way: number;
    down: number;
    goal: number;
    still: boolean;
  }[] = [];
  private readonly reels: { part: PartOf<"reel">; rate: number; turn: number; ticks: number }[] =
    [];
  private readonly plunger: PartOf<"plunger">;
  private readonly drainY: number;
  /** Step at which a part last fired or was hit. */
  private readonly lastHit = new Map<string, number>();
  private readonly serveQueue: boolean[] = [];
  private autoLaunchAt = -1;
  private pull = -1;
  private pullPosition = 0;
  private laneClosed = false;
  /** Where each part is, in millimetres from the left. */
  private readonly places = new Map<string, number>();
  private flippersOn = false;
  private nextBall = 1;
  private nudge = { x: 0, y: 0, left: 0 };
  private tiltMeter = 0;
  /** Banks stay down until this step so a ball trapped behind one can roll out. */
  private searchUntil = 0;
  private events: SimEvent[] = [];

  constructor(table: TableData, seed: number) {
    this.table = table;
    this.physics = physicsSchema.parse(table.physics);
    this.R = mm(table.ball.diameter / 2);
    this.mass = table.ball.massG / 1000;
    this.rng = new Rng(seed);
    let plunger: PartOf<"plunger"> | undefined;
    for (const part of table.parts) {
      if (part.type !== "deck") continue;
      const outline = part.outline.map(([x, y]): [number, number] => [mm(x), mm(y)]);
      this.decks.push({ id: part.id, z: mm(part.z), outline });
    }
    let drainY = 0;
    for (const part of table.parts) {
      if ("id" in part && part.id) {
        const at = "pos" in part ? part.pos : "a" in part ? part.a : null;
        if (at) this.places.set(part.id, at[0]);
      }
      const first = this.colliders.length;
      switch (part.type) {
        case "wall": {
          const n = part.path.length;
          for (let i = 0; i < (part.closed ? n : n - 1); i++) {
            this.segment(part.path[i], part.path[(i + 1) % n], part.radius, part);
          }
          break;
        }
        case "arc":
          this.arc(part);
          break;
        case "post":
          this.segment(part.pos, part.pos, part.radius, part);
          break;
        case "flipper":
          this.flippers.push({
            part,
            travel: 0,
            speed: 0,
            stroke: rad(part.strokeDeg),
            pressed: false,
          });
          break;
        case "popBumper": {
          const c = this.segment(part.pos, part.pos, part.radius, {
            material: "rubber",
            height: 40,
          });
          c.onHit = (ball, _speed, nx, ny) => {
            if (this.coolingDown(part.id, 60)) return;
            this.kick(ball, nx, ny, part.strength);
            this.fire(part.id, "bumper");
            this.pulse(part.switch);
          };
          break;
        }
        case "slingshot": {
          // Taller than it looks: the plastic on top keeps flying balls out of the middle.
          const rubber = { material: "rubber" as const, height: 90 };
          this.segment(part.b, part.c, 4, rubber);
          this.segment(part.c, part.a, 4, rubber);
          const c = this.segment(part.a, part.b, 4, rubber);
          c.onHit = (ball, speed, nx, ny) => {
            const f = this.along(c, ball);
            if (speed < 0.22 || f < 0.12 || f > 0.88 || this.coolingDown(part.id, 90)) return;
            this.kick(ball, nx, ny, part.strength);
            this.fire(part.id, "sling");
            this.pulse(part.switch);
          };
          break;
        }
        case "target": {
          const c = this.segment(part.a, part.b, 3, { material: "plastic", height: 36 });
          if (part.pass) this.hinge(c, part.pass);
          this.targets.set(part.id, c);
          c.onHit = (ball, speed, nx, ny) => {
            if (speed < 0.18 || this.coolingDown(part.id, 120)) return;
            if (part.kick > 0) {
              this.kick(ball, nx, ny, part.kick);
              this.fire(part.id, "sling");
            }
            this.lastHit.set(part.id, this.step);
            this.pulse(part.switch);
          };
          break;
        }
        case "dropTarget": {
          const c = this.segment(part.a, part.b, 3, { material: "plastic", height: 36 });
          const state = { part, collider: c, down: false };
          c.onHit = (_ball, speed) => {
            if (speed < 0.18 || state.down) return;
            state.down = true;
            c.enabled = false;
            this.pulse(part.switch);
          };
          this.drops.push(state);
          break;
        }
        case "targetBank": {
          const n = part.switches.length;
          const colliders = part.switches.map((sw, i) => {
            const p = (f: number): [number, number] => [
              part.a[0] + (part.b[0] - part.a[0]) * f,
              part.a[1] + (part.b[1] - part.a[1]) * f,
            ];
            const c = this.segment(p(i / n), p((i + 1) / n), 3, {
              material: "plastic",
              height: 36,
            });
            const key = `${part.id}.${i}`;
            c.onHit = (_ball, speed) => {
              if (speed < 0.18 || this.coolingDown(key, 120)) return;
              this.lastHit.set(key, this.step);
              this.pulse(sw);
            };
            return c;
          });
          const down = part.lowered ? 1 : 0;
          for (const c of colliders) c.enabled = !part.lowered;
          this.banks.push({ part, colliders, down, goal: down });
          break;
        }
        case "rollover":
          this.rollovers.push({ part, closed: false });
          break;
        case "gate": {
          const c = this.segment(part.a, part.b, 1, { material: "metal", height: 38 });
          this.hinge(c, part.pass);
          this.gates.set(part.id, c);
          break;
        }
        case "spinner":
          this.spinners.push({
            part,
            rate: 0,
            turn: 0,
            up: part.raised ? 1 : 0,
            goal: part.raised ? 1 : 0,
          });
          break;
        case "roamer": {
          const c = this.segment(part.path[0], part.path[0], part.radius, {
            material: "rubber",
            height: 36,
          });
          c.enabled = false;
          const lengths = part.path.slice(1).map((b, i) => {
            const a = part.path[i] ?? b;
            return mm(Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2));
          });
          const state = {
            part,
            collider: c,
            lengths,
            at: 0,
            way: 1,
            down: 1,
            goal: 1,
            still: false,
          };
          c.onHit = (_ball, speed) => {
            if (speed < 0.18 || state.goal === 1) return;
            state.goal = 1;
            this.pulse(part.switch);
          };
          this.roamers.push(state);
          break;
        }
        case "reel": {
          const c = this.segment(part.pos, part.pos, part.radius, {
            material: "plastic",
            height: 36,
          });
          const state = { part, rate: 0, turn: 0, ticks: 0 };
          c.onHit = (ball, speed, nx, ny) => {
            if (speed < 0.15) return;
            // The rim carries the ball along a little.
            const side = this.rng.next() < 0.5 ? -1 : 1;
            ball.vx += -ny * side * speed * 0.25;
            ball.vy += nx * side * speed * 0.25;
            state.rate = Math.min(9, state.rate + speed * 2.4);
          };
          this.reels.push(state);
          break;
        }
        case "captiveBall": {
          const state = { part, out: 0, speed: 0 };
          const c = this.segment(part.pos, part.pos, table.ball.diameter / 2, {
            material: "metal",
            height: 38,
          });
          c.onHit = (_ball, speed) => {
            if (speed < 0.3 || this.coolingDown(part.id, 200)) return;
            this.lastHit.set(part.id, this.step);
            state.speed = speed;
            this.events.push({ t: "hit", surface: "ball", speed, x: part.pos[0] });
            this.pulse(part.switch);
          };
          this.captives.push(state);
          break;
        }
        case "kicker":
          this.kickers.push({ part, enabled: part.enabled });
          if (part.aim) this.turns.set(part.id, 0);
          break;
        case "ramp":
          this.ramp(part);
          break;
        case "plunger":
          plunger = part;
          break;
        case "drain":
          drainY = mm(part.y);
          break;
        case "decor":
          if (part.follows && !this.turns.has(part.follows.id)) this.turns.set(part.follows.id, 0);
          break;
        case "deck":
          break;
      }
      // Everything this part added stands on the same floor.
      const base = this.floorOf(part);
      if (base !== 0) {
        for (const c of this.colliders.slice(first)) {
          c.base += base;
          c.top += base;
        }
      }
    }
    if (!plunger) throw new Error("The table has no plunger");
    this.plunger = plunger;
    this.drainY = drainY;
  }

  // ---------------------------------------------------------------- building

  /** Height of the floor under a part, in metres. */
  private floorOf(part: object): number {
    const id = "deck" in part ? part.deck : undefined;
    if (!id) return 0;
    const deck = this.decks.find((d) => d.id === id);
    if (!deck) throw new Error(`Unknown deck "${id}"`);
    return deck.z;
  }

  private segment(
    a: readonly [number, number] | undefined,
    b: readonly [number, number] | undefined,
    radius: number,
    look: { material: Material; height: number },
  ): Collider {
    if (!a || !b) throw new Error("A wall is missing a point");
    const c: Collider = {
      kind: "segment",
      ax: mm(a[0]),
      ay: mm(a[1]),
      bx: mm(b[0]),
      by: mm(b[1]),
      arcR: 0,
      mx: 0,
      my: 0,
      spread: 0,
      r: mm(radius),
      base: 0,
      top: mm(look.height),
      material: look.material,
      enabled: true,
      passX: 0,
      passY: 0,
      oneWay: false,
      onHit: null,
    };
    this.colliders.push(c);
    return c;
  }

  /** Lets balls through in one direction. */
  private hinge(c: Collider, pass: readonly [number, number]): void {
    const n = Math.sqrt(pass[0] ** 2 + pass[1] ** 2) || 1;
    c.oneWay = true;
    c.passX = pass[0] / n;
    c.passY = pass[1] / n;
  }

  private arc(part: PartOf<"arc">): void {
    const middle = rad((part.from + part.to) / 2);
    const point = (deg: number): [number, number] => [
      part.center[0] + part.arcRadius * cos(rad(deg)),
      part.center[1] + part.arcRadius * sin(rad(deg)),
    ];
    const c = this.segment(point(part.from), point(part.to), part.radius, part);
    c.kind = "arc";
    c.arcR = mm(part.arcRadius);
    c.mx = cos(middle);
    c.my = sin(middle);
    c.spread = cos(rad((part.to - part.from) / 2));
    // An arc keeps its centre in passX/passY; it is never one-way.
    c.passX = mm(part.center[0]);
    c.passY = mm(part.center[1]);
  }

  private ramp(part: PartOf<"ramp">): void {
    const path = new RampPath(part);
    this.ramps.set(part.id, path);
    this.rampParts.push(part);
    if (part.diverter) this.diverters.set(part.diverter.id, false);
    if (part.exits) this.turns.set(part.exits.id, 0);
    const foot = path.at(0).z;
    // Balls on the playfield meet the low part of the ramp as walls.
    const end = path.whereAbove(foot + 0.036);
    const look = { material: "plastic" as const, height: 38 };
    const corner = (s: number, side: number): [number, number] => {
      const p = path.at(s);
      const w = path.halfWidth * side;
      return [(p.x + p.lx * w) * 1000, (p.y + p.ly * w) * 1000];
    };
    const wall = (a: [number, number], b: [number, number]) => {
      const c = this.segment(a, b, 1.5, look);
      if (foot > 0.02) {
        c.base += foot;
        c.top += foot;
      }
    };
    for (const side of [-1, 1]) {
      for (let s = 0; s < end; s += 0.03) {
        wall(corner(s, side), corner(Math.min(end, s + 0.03), side));
      }
    }
    wall(corner(end, -1), corner(end, 1));
  }

  // ---------------------------------------------------------------- stepping

  /** Runs one step of 1 ms and returns what happened. */
  advance(inputs: readonly InputEdge[]): SimEvent[] {
    this.events = [];
    this.step++;
    for (const input of inputs) this.input(input);
    this.moveParts();
    this.serve();
    for (const ball of this.balls) {
      if (ball.heldBy) continue;
      if (ball.onRamp) this.moveOnRamp(ball);
      else this.moveFree(ball);
    }
    this.collideBalls();
    this.sense();
    return this.events;
  }

  private input({ key, down }: InputEdge): void {
    if (key === "left" || key === "right") {
      for (const f of this.flippers) {
        if ((f.part.button ?? f.part.side) !== key) continue;
        f.pressed = down;
        if (down && this.flippersOn) {
          this.events.push({ t: "fire", part: f.part.id, kind: "flipper", x: f.part.pos[0] });
        }
      }
    } else if (key === "launch") {
      if (this.plunger.mode === "auto") {
        if (down) this.launch(1);
      } else if (down) this.pull = this.step;
      else if (this.pull >= 0) {
        this.launch(this.pullPosition);
        this.pull = -1;
        this.pullPosition = 0;
      }
    } else if (key !== "start" && down) {
      const p = this.physics.nudgeStrength;
      const x = key === "nudgeLeft" ? p : key === "nudgeRight" ? -p : 0;
      // Pushing the cabinet left makes the ball move right relative to the table.
      this.nudge = { x, y: key === "nudgeUp" ? p * 0.8 : p * 0.25, left: 30 };
      this.tiltMeter += 1;
      if (this.tiltMeter > 3) {
        this.events.push({ t: "tilt" });
        this.tiltMeter = 0;
      } else if (this.tiltMeter > 2) this.events.push({ t: "tiltWarning" });
    }
  }

  private moveParts(): void {
    const p = this.physics;
    if (this.pull >= 0) this.pullPosition = Math.min(1, (this.step - this.pull) / steps(900));
    this.tiltMeter = Math.max(0, this.tiltMeter - 0.7 * DT);
    for (const f of this.flippers) {
      const up = f.pressed && this.flippersOn;
      const time = (up ? p.flipperStrokeMs : p.flipperReturnMs) / 1000;
      const accel = (2 * f.stroke) / (time * time);
      f.speed += (up ? accel : -accel) * DT;
      f.travel += f.speed * DT;
      if (f.travel >= f.stroke) {
        f.travel = f.stroke;
        if (f.speed > 0) f.speed = 0;
      } else if (f.travel <= 0) {
        f.travel = 0;
        if (f.speed < -1e-6 && f.speed < -Math.abs(accel) * DT * 1.5) {
          this.events.push({ t: "fire", part: f.part.id, kind: "flipperDown", x: f.part.pos[0] });
        }
        if (f.speed < 0) f.speed = 0;
      }
    }
    for (const bank of this.banks) {
      const d = 1 / steps(bank.part.moveMs);
      const goal = this.step < this.searchUntil ? 1 : bank.goal;
      if (bank.down < goal) bank.down = Math.min(goal, bank.down + d);
      else if (bank.down > goal && !this.blocked(bank.colliders)) {
        bank.down = Math.max(goal, bank.down - d);
      }
      for (const c of bank.colliders) c.enabled = bank.down < 0.6;
    }
    for (const c of this.captives) {
      if (c.out <= 0 && c.speed <= 0) continue;
      const end = mm(c.part.travel);
      c.speed -= 1.6 * DT;
      c.out += c.speed * DT;
      if (c.out >= end) {
        c.out = end;
        if (c.speed > 0) c.speed *= -0.5;
      } else if (c.out <= 0) {
        c.out = 0;
        c.speed = 0;
      }
    }
    for (const r of this.roamers) {
      const goal = this.step < this.searchUntil ? 1 : r.goal;
      if (r.down < goal) r.down = Math.min(goal, r.down + 1 / steps(140));
      else if (r.down > goal && !this.blocked([r.collider])) {
        r.down = Math.max(goal, r.down - 1 / steps(260));
      }
      r.collider.enabled = r.down < 0.5;
      const length = r.lengths.reduce((a, b) => a + b, 0);
      if (!r.still) r.at += r.way * mm(r.part.speed) * DT;
      if (r.at >= length) r.way = -1;
      else if (r.at <= 0) r.way = 1;
      const [x, y] = this.along2(r.part.path, r.lengths, r.at);
      r.collider.ax = x;
      r.collider.bx = x;
      r.collider.ay = y;
      r.collider.by = y;
    }
    for (const s of this.reels) {
      if (s.rate <= 0) continue;
      s.rate *= 1 - 0.9 * DT;
      s.turn += s.rate * DT;
      while (s.turn * 4 >= s.ticks + 1) {
        s.ticks++;
        this.pulse(s.part.switch);
      }
      if (s.rate < 0.35) s.rate = 0;
    }
    for (const s of this.spinners) {
      s.up += Math.max(-1 / steps(250), Math.min(1 / steps(250), s.goal - s.up));
      if (s.rate <= 0) continue;
      s.rate *= 1 - 1.1 * DT;
      s.turn += s.rate * DT;
      if (s.turn >= 1) {
        s.turn -= 1;
        this.pulse(s.part.switch);
      }
      if (s.rate < 0.6) s.rate = 0;
    }
  }

  /** Where a point is after this many metres along a line. */
  private along2(path: readonly [number, number][], lengths: number[], at: number) {
    let left = Math.max(0, at);
    let i = 0;
    while (i < lengths.length - 1 && left > (lengths[i] ?? 0)) left -= lengths[i++] ?? 0;
    const a = path[i] ?? [0, 0];
    const b = path[i + 1] ?? a;
    const f = Math.min(1, left / (lengths[i] || 1));
    return [mm(a[0] + (b[0] - a[0]) * f), mm(a[1] + (b[1] - a[1]) * f)] as const;
  }

  /** A target must not rise through a ball that is standing on it. */
  private blocked(colliders: Collider[]): boolean {
    return this.balls.some(
      (b) =>
        !b.onRamp &&
        !b.heldBy &&
        colliders.some((c) => distanceTo(c, b.x, b.y) < c.r + this.R + 0.001),
    );
  }

  private inLane(ball: Ball): boolean {
    return (
      !ball.onRamp &&
      !ball.heldBy &&
      Math.abs(ball.x - mm(this.plunger.pos[0])) < 0.02 &&
      Math.abs(ball.y - mm(this.plunger.pos[1])) < 0.03
    );
  }

  private serve(): void {
    this.releaseLocked();
    this.emptyTunnels();
    const waiting = this.balls.find((b) => this.inLane(b));
    if (this.serveQueue.length > 0 && !waiting) {
      const auto = this.serveQueue.shift() === true;
      this.newBall(mm(this.plunger.pos[0]), mm(this.plunger.pos[1]) + 0.004);
      this.autoLaunchAt = auto ? this.step + steps(450) : -1;
    }
    if (this.autoLaunchAt >= 0 && this.step >= this.autoLaunchAt) {
      this.autoLaunchAt = -1;
      this.launch(1);
    }
  }

  private newBall(x: number, y: number): Ball {
    const ball: Ball = {
      id: this.nextBall++,
      x,
      y,
      z: this.R,
      vx: 0,
      vy: 0,
      vz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      onRamp: null,
      heldBy: null,
      leaving: null,
    };
    this.balls.push(ball);
    return ball;
  }

  private emptyTunnels(): void {
    for (const k of this.kickers) {
      if (k.part.look !== "tunnel") continue;
      const since = this.lastHit.get(k.part.id) ?? 0;
      if (this.step - since > steps(900) && this.balls.some((b) => b.heldBy === k.part.id)) {
        this.eject(k.part);
      }
    }
  }

  private releaseLocked(): void {
    for (const r of this.releases) {
      if (this.balls.some((b) => b.heldBy === r.part.id)) r.at = this.step + steps(900);
      if (this.step < r.at) continue;
      r.left--;
      r.at = this.step + steps(900);
      const left = this.stored.get(r.part.id) ?? 0;
      if (left <= 0) {
        this.serveQueue.push(true);
        continue;
      }
      this.stored.set(r.part.id, left - 1);
      const ball = this.newBall(mm(r.part.pos[0]), mm(r.part.pos[1]));
      ball.z = this.floorOf(r.part) + this.R;
      ball.heldBy = r.part.id;
      this.eject(r.part);
    }
    if (this.releases.some((r) => r.left <= 0)) {
      this.releases = this.releases.filter((r) => r.left > 0);
    }
  }

  private launch(power: number): void {
    let any = false;
    for (const ball of this.balls) {
      if (!this.inLane(ball)) continue;
      ball.vy = this.plunger.speed * power * (1 + 0.03 * this.rng.spread());
      any = true;
    }
    if (any)
      this.events.push({
        t: "fire",
        part: this.plunger.id,
        kind: "plunger",
        x: this.plunger.pos[0],
      });
  }

  private moveFree(ball: Ball): void {
    const p = this.physics;
    const R = this.R;
    const slope = rad(p.slopeDeg);
    ball.vy -= G * sin(slope) * DT;
    ball.vz -= G * cos(slope) * DT;
    if (this.nudge.left > 0) {
      ball.vx += this.nudge.x / 30;
      ball.vy += this.nudge.y / 30;
    }
    const speed = Math.sqrt(ball.vx ** 2 + ball.vy ** 2 + ball.vz ** 2);
    if (speed > MAX_SPEED) {
      const k = MAX_SPEED / speed;
      ball.vx *= k;
      ball.vy *= k;
      ball.vz *= k;
    }
    ball.x += ball.vx * DT;
    ball.y += ball.vy * DT;
    ball.z += ball.vz * DT;

    // The underside of a deck is a ceiling for balls below it.
    for (const d of this.decks) {
      if (
        d.z > 0 &&
        ball.z < d.z &&
        ball.z + R > d.z &&
        ball.vz > 0 &&
        inside(d.outline, ball.x, ball.y)
      ) {
        ball.z = d.z - R;
        ball.vz *= -0.3;
      }
    }
    // So is the window above a lower playfield.
    if (ball.z < 0 && ball.z + R > -0.002) {
      ball.z = -R - 0.002;
      ball.vz = -Math.abs(ball.vz) * 0.3;
    }
    const floor = this.floorUnder(ball);
    if (ball.z <= floor + R) {
      const impact = -ball.vz;
      ball.z = floor + R;
      const bounce = impact > 0.35 ? 0.3 : 0;
      if (impact > 0.5)
        this.events.push({ t: "hit", surface: "floor", speed: impact, x: ball.x * 1000 });
      this.contact(ball, 0, 0, 1, bounce, p.floorFriction, 0, 0);
      const v = Math.sqrt(ball.vx ** 2 + ball.vy ** 2);
      if (v > 0) {
        const k = Math.max(0, 1 - (p.rollingDrag * DT) / v);
        ball.vx *= k;
        ball.vy *= k;
        ball.wx *= k;
        ball.wy *= k;
      }
    }
    // Two passes settle a ball that touches two things at once.
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.colliders) if (c.enabled) this.collide(ball, c, pass);
      for (const f of this.flippers) this.collideFlipper(ball, f);
    }
    this.cabinet(ball);
    this.enterRamp(ball);
  }

  private floorUnder(ball: Ball): number {
    if (ball.z < 0) return Math.min(0, ...this.decks.map((d) => d.z));
    let z = 0;
    for (const d of this.decks) {
      if (d.z > z && ball.z > d.z && inside(d.outline, ball.x, ball.y)) z = d.z;
    }
    return z;
  }

  /** The cabinet's sides and the glass stop a ball that was knocked up into the air. */
  private cabinet(ball: Ball): void {
    const { width, length } = this.table.playfield;
    const right = mm(width) - this.R;
    const back = mm(length) - this.R;
    if (ball.x < this.R || ball.x > right) {
      ball.vx = (ball.x < this.R ? 1 : -1) * Math.abs(ball.vx) * 0.4;
      ball.x = Math.min(right, Math.max(this.R, ball.x));
    }
    if (ball.y > back) {
      ball.y = back;
      ball.vy = -Math.abs(ball.vy) * 0.4;
    }
    if (ball.z > GLASS) {
      ball.z = GLASS;
      ball.vz = -Math.abs(ball.vz) * 0.4;
    }
  }

  private bounce(material: Material, speed: number): number {
    const p = this.physics;
    const e =
      material === "rubber"
        ? p.bounceRubber
        : material === "metal"
          ? p.bounceMetal
          : material === "wood"
            ? p.bounceWood
            : p.bouncePlastic;
    return speed < 0.06 ? 0 : e / (1 + p.bounceFalloff * speed);
  }

  private collide(ball: Ball, c: Collider, pass: number): void {
    if (ball.z > c.top || ball.z < c.base) return;
    const reach = c.r + this.R;
    let nx: number;
    let ny: number;
    let d: number;
    const near = nearest(c, ball.x, ball.y);
    nx = ball.x - near.x;
    ny = ball.y - near.y;
    d = Math.sqrt(nx * nx + ny * ny);
    if (d >= reach || d === 0) return;
    nx /= d;
    ny /= d;
    if (c.oneWay) {
      // Free from behind; solid against the pass direction.
      const side = (ball.x - near.x) * c.passX + (ball.y - near.y) * c.passY;
      if (side <= 0 || ball.vx * c.passX + ball.vy * c.passY >= 0) return;
    }
    const speed = -(ball.vx * nx + ball.vy * ny);
    if (c.oneWay) d = Math.max(d, reach - 0.001);
    ball.x += nx * (reach - d);
    ball.y += ny * (reach - d);
    if (speed <= 0) return;
    this.contact(ball, nx, ny, 0, this.bounce(c.material, speed), this.physics.wallFriction, 0, 0);
    if (pass === 0 && speed > 0.25) {
      this.events.push({ t: "hit", surface: c.material, speed, x: ball.x * 1000 });
    }
    c.onHit?.(ball, speed, nx, ny);
  }

  /** Bounce plus friction with spin, against a surface moving at (sx, sy). */
  private contact(
    ball: Ball,
    nx: number,
    ny: number,
    nz: number,
    bounce: number,
    friction: number,
    sx: number,
    sy: number,
  ): void {
    const vn = (ball.vx - sx) * nx + (ball.vy - sy) * ny + ball.vz * nz;
    if (vn >= 0) return;
    const jn = -(1 + bounce) * vn;
    ball.vx += jn * nx;
    ball.vy += jn * ny;
    ball.vz += jn * nz;
    this.rub(ball, nx, ny, nz, friction * jn, sx, sy);
  }

  private rub(
    ball: Ball,
    nx: number,
    ny: number,
    nz: number,
    limit: number,
    sx: number,
    sy: number,
  ): void {
    const R = this.R;
    const rx = -nx * R;
    const ry = -ny * R;
    const rz = -nz * R;
    let tx = ball.vx - sx + ball.wy * rz - ball.wz * ry;
    let ty = ball.vy - sy + ball.wz * rx - ball.wx * rz;
    let tz = ball.vz + ball.wx * ry - ball.wy * rx;
    const n = tx * nx + ty * ny + tz * nz;
    tx -= n * nx;
    ty -= n * ny;
    tz -= n * nz;
    const slip = Math.sqrt(tx * tx + ty * ty + tz * tz);
    if (slip < 1e-9) return;
    const j = Math.min(limit, (slip * 2) / 7) / slip;
    const jx = -tx * j;
    const jy = -ty * j;
    const jz = -tz * j;
    ball.vx += jx;
    ball.vy += jy;
    ball.vz += jz;
    const k = 2.5 / (R * R);
    ball.wx += (ry * jz - rz * jy) * k;
    ball.wy += (rz * jx - rx * jz) * k;
    ball.wz += (rx * jy - ry * jx) * k;
  }

  private collideFlipper(ball: Ball, f: FlipperState): void {
    const part = f.part;
    const base = this.floorOf(part);
    if (ball.z > base + 0.035 || ball.z < base) return;
    const px = mm(part.pos[0]);
    const py = mm(part.pos[1]);
    const L = mm(part.length);
    const r1 = mm(part.baseRadius);
    const r2 = mm(part.tipRadius);
    const dx = ball.x - px;
    const dy = ball.y - py;
    if (dx * dx + dy * dy > (L + r1 + this.R * 2) ** 2) return;
    const mirror = part.side === "left" ? 1 : -1;
    const angle = rad(part.restDeg) + f.travel;
    const ux = cos(angle) * mirror;
    const uy = sin(angle);
    // Flipper frame: `a` along the bat, `b` across it.
    const a = dx * ux + dy * uy;
    const across = -dx * uy + dy * ux;
    const sign = across < 0 ? -1 : 1;
    const b = across * sign;
    const k = (r1 - r2) / L;
    const h = Math.sqrt(1 - k * k);
    const t = a * h - b * k;
    let na: number;
    let nb: number;
    let d: number;
    if (t < 0) {
      const l = Math.sqrt(a * a + b * b) || 1;
      na = a / l;
      nb = b / l;
      d = l - r1;
    } else if (t > h * L) {
      const l = Math.sqrt((a - L) ** 2 + b * b) || 1;
      na = (a - L) / l;
      nb = b / l;
      d = l - r2;
    } else {
      na = k;
      nb = h;
      d = a * k + b * h - r1;
    }
    if (d >= this.R) return;
    nb *= sign;
    const nx = na * ux - nb * uy;
    const ny = na * uy + nb * ux;
    ball.x += nx * (this.R - d);
    ball.y += ny * (this.R - d);
    const cx = ball.x - nx * this.R - px;
    const cy = ball.y - ny * this.R - py;
    const w = f.speed * mirror;
    const sx = -w * cy;
    const sy = w * cx;
    const vn = (ball.vx - sx) * nx + (ball.vy - sy) * ny;
    if (vn >= 0) return;
    const p = this.physics;
    const e = -vn < 0.08 ? 0 : p.flipperBounce / (1 + p.flipperBounceFalloff * -vn);
    // Lever arm of the contact, positive when it pushes the bat upward.
    const arm = (cx * ny - cy * nx) * mirror;
    const pushesUp = -arm > 0;
    const stopped =
      (f.travel >= f.stroke && f.speed >= 0 && pushesUp) ||
      (f.travel <= 0 && f.speed <= 0 && !pushesUp);
    const give = stopped ? 0 : (this.mass * arm * arm) / p.flipperInertia;
    const jn = (-(1 + e) * vn) / (1 + give);
    ball.vx += jn * nx;
    ball.vy += jn * ny;
    if (!stopped) f.speed -= (jn * this.mass * arm) / p.flipperInertia;
    this.rub(ball, nx, ny, 0, p.flipperFriction * jn, sx, sy);
    if (-vn > 0.3) this.events.push({ t: "hit", surface: "rubber", speed: -vn, x: ball.x * 1000 });
  }

  // ---------------------------------------------------------------- ramps

  private enterRamp(ball: Ball): void {
    if (ball.z > this.R * 1.6 && this.decks.length === 0) return;
    for (const part of this.rampParts) {
      const path = this.ramps.get(part.id) as RampPath;
      const p = path.at(0);
      if (ball.z > p.z + this.R * 1.6 || ball.z < p.z) continue;
      const h = Math.sqrt(p.tx * p.tx + p.ty * p.ty);
      const dx = ball.x - p.x;
      const dy = ball.y - p.y;
      const ahead = (dx * p.tx + dy * p.ty) / h;
      if (ahead < 0 || ahead > 0.012) continue;
      const u = dx * p.lx + dy * p.ly;
      if (Math.abs(u) > path.halfWidth) continue;
      const vs = ball.vx * p.tx + ball.vy * p.ty;
      if (vs <= 0) continue;
      ball.onRamp = {
        ramp: part.id,
        s: ahead,
        u,
        vs,
        vu: ball.vx * p.lx + ball.vy * p.ly,
      };
      return;
    }
  }

  private moveOnRamp(ball: Ball): void {
    const on = ball.onRamp;
    if (!on) return;
    const part = this.rampParts.find((r) => r.id === on.ramp) as PartOf<"ramp">;
    const path = this.ramps.get(on.ramp) as RampPath;
    const slope = rad(this.physics.slopeDeg);
    const gy = -G * sin(slope);
    const gz = -G * cos(slope);
    const p = path.at(on.s);
    // A rolling ball gets 5/7 of the pull along a slope.
    on.vs += (5 / 7) * (gy * p.ty + gz * p.tz) * DT;
    on.vu += ((5 / 7) * gy * p.ly - on.vs * on.vs * p.bend) * DT;
    const drag = this.physics.rampDrag * DT;
    on.vs -= Math.sign(on.vs) * Math.min(Math.abs(on.vs), drag);
    const before = on.s;
    on.s += on.vs * DT;
    on.u += on.vu * DT;
    const room = Math.max(0.001, path.halfWidth - this.R);
    if (Math.abs(on.u) > room) {
      on.u = Math.sign(on.u) * room;
      if (on.vu * on.u > 0) {
        if (Math.abs(on.vu) > 0.4) {
          this.events.push({
            t: "hit",
            surface: "plastic",
            speed: Math.abs(on.vu) * 0.6,
            x: ball.x * 1000,
          });
        }
        on.vu *= -0.3;
      }
    }
    for (const s of part.switches) {
      const at = s.at * path.length;
      if (before < at && on.s >= at) this.pulse(s.switch);
    }
    const div = part.diverter;
    if (div && this.diverters.get(div.id)) {
      const at = div.at * path.length;
      if (before < at && on.s >= at) {
        const kicker = this.kickers.find((k) => k.part.id === div.to);
        if (kicker) {
          this.hold(ball, kicker.part);
          return;
        }
      }
    }
    if (part.exits && on.s >= path.length) {
      const next = part.exits.to[this.turns.get(part.exits.id) ?? 0] ?? part.exits.to[0];
      const kicker = this.kickers.find((k) => k.part.id === next?.part);
      if (kicker) {
        // One ball at a time; the next one waits on the ramp.
        if (!this.balls.some((b) => b.heldBy === kicker.part.id)) this.hold(ball, kicker.part);
        else {
          on.s = path.length - 0.001;
          on.vs = 0;
        }
        return;
      }
      const other = next && this.ramps.get(next.part);
      if (next && other) {
        const s = next.at * other.length;
        ball.onRamp = { ramp: next.part, s, u: 0, vs: Math.max(0.35, on.vs), vu: 0 };
        return;
      }
    }
    const q = path.at(on.s);
    const top = Math.sqrt(q.tx * q.tx + q.ty * q.ty);
    ball.x = q.x + q.lx * on.u - (q.tx * q.tz * this.R) / (top || 1);
    ball.y = q.y + q.ly * on.u - (q.ty * q.tz * this.R) / (top || 1);
    ball.z = q.z + this.R * top;
    ball.vx = q.tx * on.vs + q.lx * on.vu;
    ball.vy = q.ty * on.vs + q.ly * on.vu;
    ball.vz = q.tz * on.vs;
    if (on.s <= 0 || on.s >= path.length) {
      if (on.s <= 0) {
        // Back out at the foot: put the ball just outside the entrance.
        ball.x = q.x + q.lx * on.u - q.tx * 0.001;
        ball.y = q.y + q.ly * on.u - q.ty * 0.001;
        ball.z = q.z + this.R;
        ball.vz = 0;
      }
      ball.wx = -ball.vy / this.R;
      ball.wy = ball.vx / this.R;
      ball.wz = 0;
      ball.onRamp = null;
    }
  }

  // ---------------------------------------------------------------- sensing

  private sense(): void {
    if (this.nudge.left > 0) this.nudge.left--;
    for (const s of this.rollovers) {
      const { pos, size } = s.part;
      const base = this.floorOf(s.part);
      const closed = this.balls.some(
        (b) =>
          !b.onRamp &&
          !b.heldBy &&
          b.z > base &&
          b.z < base + 0.03 &&
          Math.abs(b.x - mm(pos[0])) < mm(size[0]) &&
          Math.abs(b.y - mm(pos[1])) < mm(size[1]),
      );
      if (closed === s.closed) continue;
      s.closed = closed;
      this.events.push({ t: "switch", id: s.part.switch, closed });
      if (closed) this.lastHit.set(s.part.id, this.step);
    }
    const lane = this.balls.some((b) => this.inLane(b));
    if (lane !== this.laneClosed) {
      this.laneClosed = lane;
      if (this.plunger.switch) {
        this.events.push({ t: "switch", id: this.plunger.switch, closed: lane });
      }
    }
    for (const ball of this.balls) {
      if (ball.onRamp || ball.heldBy) continue;
      for (const s of this.spinners) {
        const { a, b } = s.part;
        const base = this.floorOf(s.part);
        if (s.up > 0.5 || ball.z < base || ball.z > base + 0.05) continue;
        const nx = mm(a[1] - b[1]);
        const ny = mm(b[0] - a[0]);
        const n = Math.sqrt(nx * nx + ny * ny);
        const now = ((ball.x - mm(a[0])) * nx + (ball.y - mm(a[1])) * ny) / n;
        const v = (ball.vx * nx + ball.vy * ny) / n;
        const was = now - v * DT;
        const mid =
          Math.abs(ball.x - mm((a[0] + b[0]) / 2)) + Math.abs(ball.y - mm((a[1] + b[1]) / 2));
        if (was * now < 0 && mid < n) s.rate = Math.max(s.rate, Math.abs(v) * 9);
      }
      for (const k of this.kickers) {
        if (!k.part.onPlayfield) continue;
        const base = this.floorOf(k.part);
        const dx = ball.x - mm(k.part.pos[0]);
        const dy = ball.y - mm(k.part.pos[1]);
        const inside = dx * dx + dy * dy < mm(k.part.captureRadius) ** 2;
        if (ball.leaving === k.part.id) {
          // Thrown out, or rolled back in: then it may be caught again.
          const out = dx * dx + dy * dy > (mm(k.part.captureRadius) + 0.02) ** 2;
          if (out || !this.coolingDown(k.part.id, 600)) ball.leaving = null;
        } else if (
          inside &&
          k.enabled &&
          ball.z > base &&
          ball.z < base + this.R + 0.008 &&
          // One at a time: the next ball waits outside until the hole is empty.
          !this.balls.some((b) => b.heldBy === k.part.id)
        ) {
          this.hold(ball, k.part);
          break;
        }
      }
    }
    const remaining = this.balls.filter(
      (b) => b.onRamp || b.heldBy || b.y > this.drainY || this.inLane(b),
    );
    for (let i = remaining.length; i < this.balls.length; i++) this.events.push({ t: "drain" });
    this.balls = remaining;
  }

  private hold(ball: Ball, part: PartOf<"kicker">): void {
    ball.onRamp = null;
    ball.heldBy = part.id;
    if (part.look === "tunnel") this.lastHit.set(part.id, this.step);
    ball.x = mm(part.pos[0]);
    ball.y = mm(part.pos[1]);
    ball.z = this.floorOf(part) + this.R;
    ball.vx = ball.vy = ball.vz = ball.wx = ball.wy = ball.wz = 0;
    this.events.push({ t: "switch", id: part.switch, closed: true });
  }

  private eject(part: PartOf<"kicker">): void {
    const ball = this.balls.find((b) => b.heldBy === part.id);
    if (!ball) return;
    ball.heldBy = null;
    ball.leaving = part.id;
    this.events.push({ t: "switch", id: part.switch, closed: false });
    this.fire(part.id, "kicker");
    if ("ramp" in part.eject) {
      const path = this.ramps.get(part.eject.ramp) as RampPath;
      ball.onRamp = {
        ramp: part.eject.ramp,
        s: part.eject.at * path.length,
        u: 0,
        vs: part.eject.speed,
        vu: 0,
      };
      return;
    }
    const j = part.eject.jitter;
    const aim = part.aim;
    if (part.eject.from) {
      ball.x = mm(part.eject.from[0]);
      ball.y = mm(part.eject.from[1]);
    }
    ball.z += mm(part.eject.lift);
    if (aim) {
      const a = rad(this.aimOf(part) + 40 * j * this.rng.spread());
      ball.vx = aim.speed * cos(a);
      ball.vy = aim.speed * sin(a);
      ball.vz = aim.up;
      return;
    }
    ball.vx = part.eject.velocity[0] + j * this.rng.spread();
    ball.vy = part.eject.velocity[1] * (1 + j * this.rng.spread());
    ball.vz = part.eject.velocity[2];
  }

  /** Which way a swinging kicker points now, in degrees. */
  private aimOf(part: PartOf<"kicker">): number {
    const aim = part.aim;
    if (!aim) return 0;
    const stop = aim.stops[(this.turns.get(part.id) ?? 0) - 1];
    if (stop !== undefined) return stop;
    const f = ((this.step * 1000 * DT) % aim.periodMs) / aim.periodMs;
    return aim.from + (aim.to - aim.from) * (f < 0.5 ? f * 2 : 2 - f * 2);
  }

  private collideBalls(): void {
    const reach = this.R * 2;
    for (let i = 0; i < this.balls.length; i++) {
      for (let k = i + 1; k < this.balls.length; k++) {
        const a = this.balls[i] as Ball;
        const b = this.balls[k] as Ball;
        if (a.heldBy || b.heldBy) continue;
        let nx = b.x - a.x;
        let ny = b.y - a.y;
        let nz = b.z - a.z;
        const d = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (d >= reach || d === 0) continue;
        // Balls on different ramps pass over each other.
        if (a.onRamp && b.onRamp && a.onRamp.ramp !== b.onRamp.ramp) continue;
        nx /= d;
        ny /= d;
        nz /= d;
        const push = (reach - d) / 2;
        for (const [ball, s] of [
          [a, -1],
          [b, 1],
        ] as const) {
          if (ball.onRamp) {
            const p = (this.ramps.get(ball.onRamp.ramp) as RampPath).at(ball.onRamp.s);
            ball.onRamp.s += s * push * (nx * p.tx + ny * p.ty + nz * p.tz);
          } else {
            ball.x += s * push * nx;
            ball.y += s * push * ny;
          }
        }
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
        if (v >= 0) continue;
        const j = -(v * 1.92) / 2;
        for (const [ball, s] of [
          [a, -1],
          [b, 1],
        ] as const) {
          ball.vx += s * j * nx;
          ball.vy += s * j * ny;
          ball.vz += s * j * nz;
          if (ball.onRamp) {
            const p = (this.ramps.get(ball.onRamp.ramp) as RampPath).at(ball.onRamp.s);
            ball.onRamp.vs = ball.vx * p.tx + ball.vy * p.ty + ball.vz * p.tz;
            ball.onRamp.vu = ball.vx * p.lx + ball.vy * p.ly;
          }
        }
        if (-v > 0.2) this.events.push({ t: "hit", surface: "ball", speed: -v, x: a.x * 1000 });
      }
    }
  }

  // ---------------------------------------------------------------- commands

  apply(command: Command): void {
    switch (command.t) {
      case "flippers":
        this.flippersOn = command.on;
        break;
      case "serveBall":
        this.serveQueue.push(command.auto);
        break;
      case "launch":
        this.launch(1);
        break;
      case "lock":
        if (this.balls.some((b) => b.heldBy === command.id)) {
          this.balls = this.balls.filter((b) => b.heldBy !== command.id);
          this.stored.set(command.id, (this.stored.get(command.id) ?? 0) + 1);
        }
        break;
      case "release": {
        const part = this.kickers.find((k) => k.part.id === command.id)?.part;
        if (part) this.releases.push({ part, left: command.count, at: this.step });
        break;
      }
      case "stored":
        this.stored.set(command.id, command.count);
        break;
      case "clearBalls":
        this.balls = [];
        this.stored.clear();
        this.releases = [];
        this.serveQueue.length = 0;
        this.autoLaunchAt = -1;
        break;
      case "ballSearch":
        for (const k of this.kickers) {
          const held = this.balls.find((b) => b.heldBy === k.part.id);
          if (command.ball === undefined || held?.id === command.ball) this.eject(k.part);
        }
        this.searchUntil = this.step + steps(1800);
        for (const ball of this.balls) {
          if (command.ball !== undefined && ball.id !== command.ball) continue;
          if (ball.onRamp) ball.onRamp.vs += 0.6;
          if (ball.onRamp || ball.heldBy || this.inLane(ball)) continue;
          ball.vx += 0.7 * this.rng.spread();
          ball.vy += 0.5 + 0.4 * this.rng.next();
        }
        break;
      case "rescue": {
        const found = this.balls.some((b) => b.id === command.ball);
        this.balls = this.balls.filter((b) => b.id !== command.ball);
        if (found) this.serveQueue.push(true);
        break;
      }
      case "coil":
        this.coil(command.id, command.action);
        break;
      default:
        break;
    }
  }

  private coil(id: string, action: Extract<Command, { t: "coil" }>["action"]): void {
    const on = action === "enable";
    const kicker = this.kickers.find((k) => k.part.id === id);
    if (kicker) {
      if (action === "fire") this.eject(kicker.part);
      else kicker.enabled = on;
      return;
    }
    const bank = this.banks.find((b) => b.part.id === id);
    if (bank) {
      bank.goal = action === "lower" ? 1 : 0;
      return;
    }
    const drop = this.drops.find((d) => d.part.id === id);
    if (drop) {
      drop.down = action === "lower";
      drop.collider.enabled = !drop.down;
      return;
    }
    const roamer = this.roamers.find((r) => r.part.id === id);
    if (roamer) {
      if (action === "enable" || action === "disable") roamer.still = action === "disable";
      else roamer.goal = action === "raise" ? 0 : 1;
      return;
    }
    const spinner = this.spinners.find((s) => s.part.id === id);
    if (spinner) {
      spinner.goal = action === "lower" ? 0 : 1;
      return;
    }
    const target = this.targets.get(id);
    if (target) {
      target.enabled = action !== "lower";
      return;
    }
    const gate = this.gates.get(id);
    if (gate) {
      gate.enabled = !on;
      return;
    }
    if (this.diverters.has(id)) {
      this.diverters.set(id, on);
      return;
    }
    const [exit = "", turn] = id.split(".");
    if (turn !== undefined && this.turns.has(exit)) {
      this.turns.set(exit, Number(turn));
      return;
    }
    throw new Error(`Unknown coil "${id}"`);
  }

  snapshot(): SimSnapshot {
    const parts: Record<string, number> = {};
    for (const [id, at] of this.lastHit) {
      const age = (this.step - at) / 120;
      if (age < 1) parts[id] = 1 - age;
    }
    for (const f of this.flippers) parts[f.part.id] = f.travel / f.stroke;
    for (const b of this.banks) parts[b.part.id] = b.down;
    for (const d of this.drops) parts[d.part.id] = d.down ? 1 : 0;
    for (const s of this.spinners) {
      parts[s.part.id] = s.turn;
      parts[`${s.part.id}.up`] = s.up;
    }
    for (const s of this.reels) parts[s.part.id] = s.turn;
    for (const r of this.roamers) {
      parts[r.part.id] = r.down;
      parts[`${r.part.id}.x`] = r.collider.ax * 1000;
      parts[`${r.part.id}.y`] = r.collider.ay * 1000;
    }
    for (const c of this.captives) parts[c.part.id] = c.out / mm(c.part.travel);
    for (const [id, open] of this.diverters) parts[id] = open ? 1 : 0;
    for (const [id, c] of this.targets) if (!c.enabled) parts[`${id}.down`] = 1;
    for (const [id, c] of this.gates) parts[id] = c.enabled ? 0 : 1;
    for (const [id, turn] of this.turns) parts[id] = turn;
    for (const [id, n] of this.stored) parts[`${id}.balls`] = n;
    for (const k of this.kickers) {
      if (k.part.aim) parts[`${k.part.id}.aim`] = this.aimOf(k.part);
      if (k.part.look === "shield") parts[`${k.part.id}.on`] = k.enabled ? 1 : 0;
    }
    parts[this.plunger.id] = this.pullPosition;
    return {
      balls: this.balls.map((b) => ({
        id: b.id,
        x: b.x * 1000,
        y: b.y * 1000,
        z: b.z * 1000,
        hidden: this.kickers.some(
          (k) => k.part.id === b.heldBy && (k.part.look === "hole" || k.part.look === "tunnel"),
        ),
        speed: Math.sqrt(b.vx ** 2 + b.vy ** 2 + b.vz ** 2),
        on: this.surface(b),
      })),
      parts,
    };
  }

  private surface(ball: Ball): "floor" | "ramp" | "wire" | "air" {
    const on = ball.onRamp;
    if (!on) return ball.z < this.floorUnder(ball) + this.R + 0.002 ? "floor" : "air";
    const part = this.rampParts.find((r) => r.id === on.ramp);
    const length = this.ramps.get(on.ramp)?.length ?? 1;
    return part?.wireFrom !== undefined && on.s / length > part.wireFrom ? "wire" : "ramp";
  }
  /** Number of balls anywhere on the table or waiting to be served. */
  get ballCount(): number {
    const coming = this.releases.reduce((n, r) => n + r.left, 0);
    return this.balls.length + this.serveQueue.length + coming;
  }
  /** True while a ball waits for the player to launch it. */
  get waitingForLaunch(): boolean {
    return this.balls.some((b) => this.inLane(b));
  }
  /** True while a raised flipper may be holding this ball. */
  cradled(ball: Ball): boolean {
    return (
      this.flippersOn &&
      this.flippers.some((f) => {
        const dx = ball.x - mm(f.part.pos[0]);
        const dy = ball.y - mm(f.part.pos[1]);
        return f.pressed && Math.sqrt(dx * dx + dy * dy) < mm(f.part.length) + 0.03;
      })
    );
  }
  get flipperHeld(): boolean {
    return this.flippersOn && this.flippers.some((f) => f.pressed);
  }

  // ---------------------------------------------------------------- helpers

  private along(c: Collider, ball: Ball): number {
    const dx = c.bx - c.ax;
    const dy = c.by - c.ay;
    return ((ball.x - c.ax) * dx + (ball.y - c.ay) * dy) / (dx * dx + dy * dy);
  }
  private kick(ball: Ball, nx: number, ny: number, strength: number): void {
    const s = strength * (1 + 0.08 * this.rng.spread());
    const v = ball.vx * nx + ball.vy * ny;
    if (v >= s) return;
    ball.vx += (s - v) * nx;
    ball.vy += (s - v) * ny;
  }
  private coolingDown(id: string, wait: number): boolean {
    return this.step - (this.lastHit.get(id) ?? -1e9) < wait;
  }
  private fire(part: string, kind: "bumper" | "sling" | "kicker"): void {
    this.lastHit.set(part, this.step);
    this.events.push({ t: "fire", part, kind, x: this.places.get(part) ?? 0 });
  }
  private pulse(id: string): void {
    this.events.push({ t: "switch", id, closed: true }, { t: "switch", id, closed: false });
  }
}

function nearest(c: Collider, x: number, y: number): { x: number; y: number } {
  if (c.kind === "arc") {
    const dx = x - c.passX;
    const dy = y - c.passY;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    if ((dx * c.mx + dy * c.my) / d >= c.spread) {
      return { x: c.passX + (dx / d) * c.arcR, y: c.passY + (dy / d) * c.arcR };
    }
    const toA = (x - c.ax) ** 2 + (y - c.ay) ** 2;
    const toB = (x - c.bx) ** 2 + (y - c.by) ** 2;
    return toA < toB ? { x: c.ax, y: c.ay } : { x: c.bx, y: c.by };
  }
  const dx = c.bx - c.ax;
  const dy = c.by - c.ay;
  const l = dx * dx + dy * dy;
  const f = l === 0 ? 0 : Math.max(0, Math.min(1, ((x - c.ax) * dx + (y - c.ay) * dy) / l));
  return { x: c.ax + dx * f, y: c.ay + dy * f };
}
function distanceTo(c: Collider, x: number, y: number): number {
  const p = nearest(c, x, y);
  return Math.sqrt((x - p.x) ** 2 + (y - p.y) ** 2);
}

/** Is a point inside a closed outline? Counts how many edges lie to the right of it. */
function inside(outline: readonly [number, number][], x: number, y: number): boolean {
  let is = false;
  for (let i = 0, k = outline.length - 1; i < outline.length; k = i++) {
    const [ax, ay] = outline[i] as [number, number];
    const [bx, by] = outline[k] as [number, number];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is;
  }
  return is;
}
