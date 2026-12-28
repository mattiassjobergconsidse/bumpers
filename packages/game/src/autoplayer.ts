import type { InputEdge, PartOf } from "@bumpers/format";
import { cos, Rng, rad, sin } from "@bumpers/sim";
import type { Game } from "./index";

/** Plays by itself: flips when a ball rolls over a random spot of a flipper. For testing. */
export class AutoPlayer {
  private readonly rng: Rng;
  private readonly game: Game;
  private readonly hands: {
    part: PartOf<"flipper">;
    spot: number;
    upUntil: number;
    ready: number;
  }[];
  private step = 0;
  private launchAt = 0;
  private pulling = false;
  /** Button kept down: for a harder launch, or to steer a game on the display. */
  private steer: { key: "left" | "right"; until: number } | null = null;

  constructor(game: Game, seed: number) {
    this.game = game;
    this.rng = new Rng(seed);
    this.hands = game.module.table.parts
      .filter((p) => p.type === "flipper")
      .map((part) => ({ part, spot: 40, upUntil: 0, ready: 0 }));
  }

  private hold(out: InputEdge[], key: "left" | "right", ms: number): void {
    // Let go of the other button first, or it would stay down for ever.
    if (this.steer) out.push({ key: this.steer.key, down: false });
    out.push({ key, down: true });
    this.steer = { key, until: this.step + Math.round(ms) };
  }

  next(): InputEdge[] {
    this.step++;
    const out: InputEdge[] = [];
    const { world, rules } = this.game;
    if (rules.state.phase === "attract" && this.step % 500 === 1) {
      out.push({ key: "start", down: true }, { key: "start", down: false });
    }
    if (this.pulling && this.step >= this.launchAt) {
      out.push({ key: "launch", down: false });
      this.pulling = false;
      this.launchAt = this.step + 1500;
    } else if (!this.pulling && world.waitingForLaunch && this.step >= this.launchAt + 500) {
      out.push({ key: "launch", down: true });
      this.pulling = true;
      if (this.rng.next() < 0.4) this.hold(out, "left", 1400);
      this.launchAt = this.step + 650 + Math.round(this.rng.next() * 350);
    }
    if (this.steer && this.step >= this.steer.until) {
      out.push({ key: this.steer.key, down: false });
      this.steer = null;
    }
    if (rules.holding && !this.steer) {
      this.hold(out, this.rng.next() < 0.5 ? "left" : "right", 100 + this.rng.next() * 900);
    }
    if (this.step % 4000 === 0 && !world.waitingForLaunch && this.game.view().launchLabel) {
      out.push({ key: "launch", down: true }, { key: "launch", down: false });
    }
    for (const hand of this.hands) {
      const { part } = hand;
      if (hand.upUntil > 0) {
        if (this.step < hand.upUntil) continue;
        out.push({ key: part.button ?? part.side, down: false });
        hand.upUntil = 0;
        hand.ready = this.step + 120;
        hand.spot = 18 + this.rng.next() * 52;
        continue;
      }
      if (this.step < hand.ready) continue;
      const m = part.side === "left" ? 1 : -1;
      const ux = cos(rad(part.restDeg)) * m;
      const uy = sin(rad(part.restDeg));
      const hit = world.balls.some((b) => {
        if (b.z > 0.03 || b.onRamp || b.heldBy) return false;
        const dx = b.x * 1000 - part.pos[0];
        const dy = b.y * 1000 - part.pos[1];
        const along = dx * ux + dy * uy;
        const above = (-dx * uy + dy * ux) * m;
        return along > hand.spot && along < part.length + 14 && above > 0 && above < 34;
      });
      if (!hit) continue;
      out.push({ key: part.button ?? part.side, down: true });
      hand.upUntil = this.step + 110 + Math.round(this.rng.next() * 80);
    }
    return out;
  }
}
