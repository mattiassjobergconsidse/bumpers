import {
  type Command,
  type DisplayView,
  type InputEdge,
  parseTable,
  type SimEvent,
  type SimSnapshot,
  type TableAudio,
  type TableData,
  type TableLook,
} from "@bumpers/format";
import { type AnyRules, RulesRuntime } from "@bumpers/rules";
import { STEPS_PER_SECOND, seedFrom, World } from "@bumpers/sim";

export { STEPS_PER_SECOND } from "@bumpers/sim";
export { AutoPlayer } from "./autoplayer";

/** A table folder's default export. */
export interface TableModule {
  table: TableData;
  rules: AnyRules;
  /** First one is the default. */
  looks: TableLook[];
  audio: TableAudio | undefined;
}
export const defineTable = (
  data: unknown,
  rules: AnyRules,
  looks: TableLook[] = [],
  audio?: TableAudio,
): TableModule => ({
  table: parseTable(data),
  rules,
  looks,
  audio,
});

export interface ReplayLog {
  tableId: string;
  seed: string;
  /** [step, key, down] */
  inputs: [number, InputEdge["key"], boolean][];
  steps: number;
}
export interface StepResult {
  events: SimEvent[];
  commands: Command[];
}

/** No switch for this long means a ball is stuck. */
const SEARCH_AFTER = 12 * STEPS_PER_SECOND;
/** Nor may a ball stay this close (m) to one spot for this long, however many switches it hits. */
const TRAPPED_AFTER = 15 * STEPS_PER_SECOND;
const TRAPPED_WITHIN = 0.06;
/** Pushes before a stuck ball is launched again. */
const TRIES = 3;

/** One running machine: physics and rules, stepped together. Knows nothing about any table. */
export class Game {
  readonly module: TableModule;
  readonly world: World;
  readonly rules: RulesRuntime;
  readonly log: ReplayLog;
  searches = 0;
  rescues = 0;
  private quiet = 0;
  private quietSearches = 0;
  private readonly spots = new Map<
    number,
    { x: number; y: number; since: number; tries: number }
  >();
  /** Where balls got stuck lately. One that falls back into the same place is not pushed for ever. */
  private readonly traps: { x: number; y: number; tries: number; at: number }[] = [];

  constructor(module: TableModule, seed: string) {
    this.module = module;
    const n = seedFrom(seed);
    this.world = new World(module.table, n);
    this.rules = new RulesRuntime(module.rules, n ^ 0x5bd1e995);
    this.log = { tableId: module.table.id, seed, inputs: [], steps: 0 };
  }

  /** Runs exactly one millisecond. */
  step(inputs: readonly InputEdge[] = []): StepResult {
    this.log.steps++;
    for (const i of inputs) this.log.inputs.push([this.log.steps, i.key, i.down]);
    const events = this.world.advance(inputs);
    const commands = this.rules.handle(events, inputs);
    const busy =
      this.rules.state.phase !== "playing" ||
      this.world.waitingForLaunch ||
      this.world.flipperHeld ||
      this.rules.holding ||
      events.some((e) => e.t === "switch" || e.t === "drain");
    this.quiet = busy ? 0 : this.quiet + 1;
    if (busy) this.quietSearches = 0;
    if (this.quiet > SEARCH_AFTER) {
      this.quiet = SEARCH_AFTER - 2 * STEPS_PER_SECOND;
      this.searches++;
      this.quietSearches++;
      if (this.quietSearches <= TRIES + 1) commands.push({ t: "ballSearch" });
      else {
        for (const b of this.world.balls) commands.push({ t: "rescue", ball: b.id });
        this.rescues += this.world.balls.length;
        this.quietSearches = 0;
        this.quiet = 0;
      }
    }
    if (this.log.steps % 250 === 0) commands.push(...this.freeTrapped());
    for (const command of commands) this.world.apply(command);
    return { events, commands };
  }

  /** Pushes balls that stay in one spot. After a few tries they are launched again. */
  private freeTrapped(): Command[] {
    const { world, log } = this;
    const alive = new Set(world.balls.map((b) => b.id));
    for (const id of this.spots.keys()) if (!alive.has(id)) this.spots.delete(id);
    if (world.waitingForLaunch || this.rules.holding) {
      this.spots.clear();
      return [];
    }
    const out: Command[] = [];
    for (const b of world.balls) {
      const spot = this.spots.get(b.id);
      const near =
        spot && Math.abs(b.x - spot.x) < TRAPPED_WITHIN && Math.abs(b.y - spot.y) < TRAPPED_WITHIN;
      if (!near || world.cradled(b)) {
        this.spots.set(b.id, { x: b.x, y: b.y, since: log.steps, tries: 0 });
      } else if (log.steps - spot.since > TRAPPED_AFTER) {
        this.searches++;
        const trap = this.trapAt(b.x, b.y);
        spot.tries = Math.max(spot.tries, trap.tries) + 1;
        trap.tries = spot.tries;
        trap.at = log.steps;
        spot.since = log.steps - TRAPPED_AFTER + 2 * STEPS_PER_SECOND;
        if (spot.tries <= TRIES) out.push({ t: "ballSearch", ball: b.id });
        else {
          this.rescues++;
          trap.tries = 0;
          out.push({ t: "rescue", ball: b.id });
        }
      }
    }
    return out;
  }
  /** The place that made trouble here in the last half minute, or a new one. */
  private trapAt(x: number, y: number) {
    const fresh = this.traps.filter((t) => this.log.steps - t.at < 2 * TRAPPED_AFTER);
    let trap = fresh.find(
      (t) => Math.abs(t.x - x) < TRAPPED_WITHIN && Math.abs(t.y - y) < TRAPPED_WITHIN,
    );
    if (!trap) {
      trap = { x, y, tries: 0, at: 0 };
      fresh.push(trap);
    }
    this.traps.splice(0, this.traps.length, ...fresh);
    return trap;
  }

  snapshot(): SimSnapshot {
    return this.world.snapshot();
  }
  view(): DisplayView {
    return this.rules.view();
  }
}

/** Plays a recorded game again. Same table, seed and inputs give the same result. */
export function replay(module: TableModule, log: ReplayLog): Game {
  const game = new Game(module, log.seed);
  let next = 0;
  for (let step = 1; step <= log.steps; step++) {
    const inputs: InputEdge[] = [];
    while (log.inputs[next]?.[0] === step) {
      const [, key, down] = log.inputs[next++] as ReplayLog["inputs"][number];
      inputs.push({ key, down });
    }
    game.step(inputs);
  }
  return game;
}
