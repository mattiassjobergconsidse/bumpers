import type {
  Command,
  DisplayView,
  DotDrawing,
  InputEdge,
  LampMode,
  SimEvent,
} from "@bumpers/format";

/** Steps are milliseconds; see STEPS_PER_SECOND in the simulation. */
export type Lamps = Record<string, LampMode>;

/** What a table's rules can see and do. */
export interface Ctx<S> {
  /** This player's own state. Plain JSON only. */
  readonly state: S;
  readonly player: number;
  readonly ballNumber: number;
  readonly ballsInPlay: number;
  /** Milliseconds since the machine was switched on. */
  readonly time: number;
  readonly extraBalls: number;
  /** This player's score so far. */
  readonly total: number;
  /** True while a lost ball would come back. */
  readonly ballSaved: boolean;
  /** True while the player keeps a button pressed. */
  held(key: InputEdge["key"]): boolean;
  /** Switches the flippers off and on, for games on the display. */
  flippers(on: boolean): void;
  /** Adds points and returns them. */
  score(points: number): number;
  coil(id: string, action: Extract<Command, { t: "coil" }>["action"]): void;
  sound(id: string): void;
  /** Shows a message on the display for a while. */
  say(title: string, sub?: string, ms?: number): void;
  /** Runs the handler "timer:<name>" later. Starting it again restarts it. */
  after(name: string, ms: number): void;
  cancel(name: string): void;
  /** Milliseconds left, or 0 when the timer is not running. */
  timeLeft(name: string): number;
  /** Puts more balls in play. */
  addBalls(count: number): void;
  /** Keeps the ball that lies in this hole, and puts a new one in play instead. */
  lockBall(id: string): void;
  /** Lets locked balls out of the hole, in addition to those in play. */
  releaseBalls(id: string, count: number): void;
  /** Tells how many locked balls this player has. Use it when a ball starts. */
  showLocked(id: string, count: number): void;
  /** Balls lost during this time come back. */
  ballSave(ms: number): void;
  extraBall(): void;
  /** Random number 0–1 from the game's own seeded generator. */
  random(): number;
}

type Handler<S> = (ctx: Ctx<S>) => void;

export interface Rules<S> {
  ballsPerGame?: number;
  ballSaveMs?: number;
  /** State for one player at the start of a game. */
  initial(): S;
  onBallStart?: Handler<S>;
  /** Only one ball is left after a multiball. */
  onMultiballEnd?: Handler<S>;
  /** Points added when the ball is over. */
  bonus?(ctx: Ctx<S>): number;
  onBallEnd?: Handler<S>;
  /** Keys: "switch:<id>", "timer:<name>", "input:left", "input:right", "input:launch",
   * "launched" (the plunger sent a ball away). */
  on: Record<string, Handler<S>>;
  /** Every lamp that is not off, worked out from the state. */
  lamps?(ctx: Ctx<S>): Lamps;
  /** Line shown under the score when there is no message. */
  status?(ctx: Ctx<S>): string;
  /** Moving picture instead of the score. */
  picture?(ctx: Ctx<S>): DotDrawing[] | null;
  /** General light over the table, 0–1. */
  lights?(ctx: Ctx<S>): number;
  /** Name of what the launch button does now, or "". Shown on the button. */
  launchLabel?(ctx: Ctx<S>): string;
  /** Name of the tune that fits right now, and how intense it is (0–2). */
  music?(ctx: Ctx<S>): [id: string, level: number];
  /** True while the rules keep a ball in a hole on purpose, so nobody searches for it. */
  holding?(ctx: Ctx<S>): boolean;
}
// biome-ignore lint/suspicious/noExplicitAny: a table's state type is private to that table
export type AnyRules = Rules<any>;
export const defineRules = <S>(rules: Rules<S>): Rules<S> => rules;

interface PlayerState {
  score: number;
  ball: number;
  extraBalls: number;
  state: unknown;
}
export interface RulesState {
  phase: "attract" | "playing" | "bonus" | "over";
  time: number;
  players: PlayerState[];
  current: number;
  ballsInPlay: number;
  saveUntil: number;
  /** The save clock starts when the ball is launched. */
  savePending: number;
  tilted: boolean;
  timers: { name: string; at: number }[];
  message: { title: string; sub: string; until: number } | null;
  lamps: Lamps;
  lights: number;
  music: string;
  level: number;
  held: InputEdge["key"][];
  random: number;
}

const BONUS_MS = 2200;
const OVER_MS = 1500;

/** Runs one table's rules plus everything machines share: players, balls, ball save, tilt, bonus. */
export class RulesRuntime {
  state: RulesState;
  private readonly rules: AnyRules;
  private out: Command[] = [];

  constructor(rules: AnyRules, seed: number) {
    this.rules = rules;
    this.state = {
      phase: "attract",
      time: 0,
      players: [],
      current: 0,
      ballsInPlay: 0,
      saveUntil: 0,
      savePending: 0,
      tilted: false,
      timers: [],
      message: null,
      lamps: {},
      lights: 1,
      music: "",
      level: 0,
      held: [],
      random: seed >>> 0,
    };
  }

  private get playing(): boolean {
    return this.state.phase === "playing";
  }

  /** True when the table's own rules are running. */
  private get active(): boolean {
    return this.playing && !this.state.tilted && this.state.players.length > 0;
  }
  /** True while a ball is kept in a hole on purpose. */
  get holding(): boolean {
    return this.active && (this.rules.holding?.(this.ctx()) ?? false);
  }

  handle(events: readonly SimEvent[], inputs: readonly InputEdge[]): Command[] {
    this.out = [];
    const s = this.state;
    s.time++;
    let changed = false;
    for (const input of inputs) {
      s.held = s.held.filter((k) => k !== input.key);
      if (!input.down) {
        changed = true;
        continue;
      }
      s.held.push(input.key);
      changed = true;
      if (input.key === "start") this.start();
      else if (this.playing && !s.tilted) this.run(`input:${input.key}`);
    }
    for (const event of events) {
      if (event.t === "drain") {
        changed = true;
        this.drained();
      } else if (event.t === "tilt" && this.playing && !s.tilted) {
        changed = true;
        s.tilted = true;
        s.saveUntil = 0;
        this.out.push({ t: "flippers", on: false }, { t: "sound", id: "tilt" });
        s.message = { title: "TILT", sub: "", until: s.time + 4000 };
      } else if (event.t === "tiltWarning" && this.playing) {
        this.out.push({ t: "sound", id: "warning" });
        s.message = { title: "CAREFUL", sub: "", until: s.time + 1000 };
      } else if (event.t === "fire" && event.kind === "plunger") {
        if (s.savePending > 0) s.saveUntil = s.time + s.savePending;
        s.savePending = 0;
        changed = true;
        if (this.playing && !s.tilted) this.run("launched");
      } else if (event.t === "switch" && event.closed && this.playing && !s.tilted) {
        changed = true;
        this.run(`switch:${event.id}`);
      }
    }
    if (s.timers.some((t) => t.at <= s.time)) {
      changed = true;
      const due = s.timers.filter((t) => t.at <= s.time);
      s.timers = s.timers.filter((t) => t.at > s.time);
      for (const t of due) {
        if (t.name === "$bonus") this.nextBall();
        else if (t.name === "$attract") {
          if (s.phase === "over") s.phase = "attract";
        } else if (this.playing && !s.tilted) this.run(`timer:${t.name}`);
      }
    }
    if (changed || s.time % 100 === 1) this.updateLamps();
    return this.out;
  }

  private start(): void {
    const s = this.state;
    const add = () =>
      s.players.push({ score: 0, ball: 1, extraBalls: 0, state: this.rules.initial() });
    if (s.phase === "attract" || s.phase === "over") {
      s.players = [];
      s.timers = [];
      add();
      s.current = 0;
      s.phase = "playing";
      this.out.push({ t: "clearBalls" }, { t: "sound", id: "start" });
      this.startBall();
    } else if (this.playing && s.players.length < 4 && s.players.every((p) => p.ball === 1)) {
      add();
      s.message = { title: `PLAYER ${s.players.length} ADDED`, sub: "", until: s.time + 1500 };
      this.out.push({ t: "sound", id: "start" });
    }
  }

  private startBall(): void {
    const s = this.state;
    s.phase = "playing";
    s.tilted = false;
    s.timers = [];
    s.ballsInPlay = 1;
    s.saveUntil = 0;
    s.savePending = this.rules.ballSaveMs ?? 8000;
    s.message = null;
    this.out.push({ t: "flippers", on: true }, { t: "serveBall", auto: false });
    this.rules.onBallStart?.(this.ctx());
  }

  private drained(): void {
    const s = this.state;
    if (!this.playing) return;
    if (!s.tilted && s.time < s.saveUntil) {
      this.out.push({ t: "serveBall", auto: true }, { t: "sound", id: "save" });
      // The save lasts its whole time: a second unlucky ball comes back too.
      if (s.ballsInPlay === 1) {
        s.message = { title: "BALL SAVED", sub: "SHOOT AGAIN", until: s.time + 1800 };
      }
      return;
    }
    s.ballsInPlay = Math.max(0, s.ballsInPlay - 1);
    if (s.ballsInPlay === 1 && !s.tilted) this.rules.onMultiballEnd?.(this.ctx());
    if (s.ballsInPlay > 0) return;
    const player = s.players[s.current] as PlayerState;
    let bonus = 0;
    if (!s.tilted) {
      bonus = Math.round(this.rules.bonus?.(this.ctx()) ?? 0);
      player.score += bonus;
    }
    this.rules.onBallEnd?.(this.ctx());
    s.phase = "bonus";
    s.timers = [{ name: "$bonus", at: s.time + BONUS_MS }];
    s.message = {
      title: s.tilted ? "TILT" : `BONUS ${format(bonus)}`,
      sub: s.tilted ? "NO BONUS" : "",
      until: s.time + BONUS_MS,
    };
    this.out.push({ t: "flippers", on: false }, { t: "sound", id: "drain" });
  }

  private nextBall(): void {
    const s = this.state;
    const player = s.players[s.current] as PlayerState;
    if (player.extraBalls > 0) {
      player.extraBalls--;
      this.startBall();
      s.message = { title: "EXTRA BALL", sub: "SHOOT AGAIN", until: s.time + 2000 };
      return;
    }
    player.ball++;
    const balls = this.rules.ballsPerGame ?? 3;
    s.current = (s.current + 1) % s.players.length;
    const next = s.players[s.current] as PlayerState;
    if (next.ball > balls) {
      s.phase = "over";
      s.current = 0;
      for (const p of s.players) p.ball = balls;
      const best = Math.max(...s.players.map((p) => p.score));
      s.message = { title: "GAME OVER", sub: format(best), until: s.time + OVER_MS * 4 };
      s.timers = [{ name: "$attract", at: s.time + OVER_MS * 4 }];
      this.out.push({ t: "sound", id: "over" });
      return;
    }
    this.startBall();
  }

  private run(key: string): void {
    this.rules.on[key]?.(this.ctx());
  }

  private ctx(): Ctx<unknown> {
    const s = this.state;
    const player = s.players[s.current] as PlayerState;
    const out = this.out;
    return {
      state: player.state,
      player: s.current,
      ballNumber: player.ball,
      ballsInPlay: s.ballsInPlay,
      time: s.time,
      extraBalls: player.extraBalls,
      total: player.score,
      ballSaved: s.savePending > 0 || s.time < s.saveUntil,
      held: (key) => s.held.includes(key),
      flippers: (on) => out.push({ t: "flippers", on }),
      score: (points) => {
        player.score += points;
        return points;
      },
      coil: (id, action) => out.push({ t: "coil", id, action }),
      sound: (id) => out.push({ t: "sound", id }),
      say: (title, sub = "", ms = 1800) => {
        s.message = { title, sub, until: s.time + ms };
      },
      after: (name, ms) => {
        s.timers = s.timers.filter((t) => t.name !== name);
        s.timers.push({ name, at: s.time + Math.round(ms) });
      },
      cancel: (name) => {
        s.timers = s.timers.filter((t) => t.name !== name);
      },
      timeLeft: (name) => Math.max(0, (s.timers.find((t) => t.name === name)?.at ?? 0) - s.time),
      addBalls: (count) => {
        s.ballsInPlay += count;
        for (let i = 0; i < count; i++) out.push({ t: "serveBall", auto: true });
      },
      lockBall: (id) => {
        out.push({ t: "lock", id }, { t: "serveBall", auto: true });
      },
      releaseBalls: (id, count) => {
        s.ballsInPlay += count;
        out.push({ t: "release", id, count });
      },
      showLocked: (id, count) => out.push({ t: "stored", id, count }),
      ballSave: (ms) => {
        s.saveUntil = Math.max(s.saveUntil, s.time + ms);
      },
      extraBall: () => {
        player.extraBalls++;
      },
      random: () => {
        s.random = (Math.imul(s.random, 1664525) + 1013904223) >>> 0;
        return s.random / 4294967296;
      },
    };
  }

  /** "bonus" and "over" are the same on every table. */
  private tune(): [string, number] {
    if (this.active) return this.rules.music?.(this.ctx()) ?? ["", 0];
    const { phase, tilted } = this.state;
    return (phase === "bonus" && !tilted) || phase === "over" ? [phase, 0] : ["", 0];
  }

  private updateLamps(): void {
    const s = this.state;
    const lamps = this.active ? (this.rules.lamps?.(this.ctx()) ?? {}) : {};
    const lights = this.active ? (this.rules.lights?.(this.ctx()) ?? 1) : 1;
    if (lights !== s.lights) this.out.push({ t: "lights", level: lights });
    s.lights = lights;
    const [music, level] = this.tune();
    if (music !== s.music || level !== s.level) this.out.push({ t: "music", id: music, level });
    s.music = music;
    s.level = level;
    for (const id of new Set([...Object.keys(s.lamps), ...Object.keys(lamps)])) {
      const mode = lamps[id] ?? "off";
      if ((s.lamps[id] ?? "off") !== mode) this.out.push({ t: "lamp", id, mode });
    }
    s.lamps = lamps;
  }

  view(): DisplayView {
    const s = this.state;
    const message = s.message && s.message.until > s.time ? s.message : null;
    const status =
      this.playing && s.players.length > 0 ? (this.rules.status?.(this.ctx()) ?? "") : "";
    return {
      phase: s.phase,
      players: s.players.map((p) => ({ score: p.score, ball: p.ball })),
      current: s.current,
      title: message?.title ?? "",
      sub: message ? message.sub : status,
      ballSave: s.savePending > 0 || s.time < s.saveUntil,
      tilted: s.tilted,
      picture: this.active && !message ? (this.rules.picture?.(this.ctx()) ?? null) : null,
      launchLabel: this.active ? (this.rules.launchLabel?.(this.ctx()) ?? "") : "",
    };
  }
}

/** 1234567 → "1,234,567" */
export const format = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** 50000000 → "50M" */
export function short(n: number): string {
  if (n >= 1e9) return `${Math.round(n / 1e7) / 100}B`;
  if (n >= 1e6) return `${Math.round(n / 1e5) / 10}M`;
  if (n >= 1e3) return `${Math.round(n / 100) / 10}K`;
  return String(n);
}
