import type { DotDrawing, InputEdge } from "@bumpers/format";
import { format } from "@bumpers/rules";

const BACK = "←";
/** What the flippers can choose from. A space is shown as a low line. */
const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ0123456789_"];
const LENGTH = 3;
/** Times in ms. Frantic flipping at the end of a game must not pick letters. */
const DEAF = 1800;
const NEWS = 4200;
const HOLD = 420;
const REPEAT = 95;
const PATIENCE = 30_000;
const THANKS = 2000;

export interface Winner {
  /** Number of the player, from 1. */
  player: number;
  /** Place in the list, from 1. */
  place: number;
  score: number;
  /** Shown to begin with: what this player wrote the last time. */
  name: string;
}
export interface InitialsWords {
  first: string;
  place: (n: number) => string;
  player: string;
  hint: string;
}
export interface InitialsHost {
  words: InitialsWords;
  /** With several players the display says whose turn it is. */
  several: boolean;
  done(winner: Winner, name: string): void;
  sound(id: "first" | "listed" | "turn" | "pick" | "signed"): void;
}
const W = 128;
const middle = (text: string, y: number, big = false, level = 255): DotDrawing => ({
  t: "text",
  text,
  x: Math.round((W - text.length * (big ? 12 : 6)) / 2),
  y,
  big,
  level,
});

/**
 * Three letters on the dot display for each player who reached the list: the flippers turn the
 * letter, launch or start takes it. The keyboard can also write. Knows nothing about storage;
 * time comes from outside, in ms, and stands still while the game is paused.
 */
export class InitialsEntry {
  private readonly host: InitialsHost;
  private readonly waiting: Winner[];
  private phase: "news" | "letters" | "thanks" = "news";
  private now = 0;
  private since = 0;
  private touched = 0;
  private deaf = DEAF;
  private announced = false;
  private letters: string[] = [];
  private at = 0;
  private held: { by: number; next: number } | null = null;

  constructor(winners: readonly Winner[], host: InitialsHost) {
    this.host = host;
    this.waiting = [...winners];
    this.begin();
  }

  get over(): boolean {
    return this.waiting.length === 0;
  }
  private begin(): void {
    const winner = this.waiting[0];
    this.phase = "news";
    this.since = this.now;
    this.announced = false;
    this.held = null;
    this.at = 0;
    const name = [...(winner?.name ?? "").replaceAll(" ", "_")].filter((c) => LETTERS.includes(c));
    this.letters = Array.from({ length: LENGTH }, (_, i) => name[i] ?? (name.length ? "_" : "A"));
  }
  private get name(): string {
    // Nobody can go back from the first letter, so the sign for it is never saved.
    return this.letters
      .map((c) => (c === BACK ? "_" : c))
      .join("")
      .replaceAll("_", " ")
      .trimEnd();
  }
  private to(phase: "letters" | "thanks"): void {
    this.phase = phase;
    this.since = this.now;
    this.touched = this.now;
    this.held = null;
  }
  private sign(): void {
    const winner = this.waiting[0];
    if (!winner) return;
    this.to("thanks");
    this.host.done(winner, this.name);
    this.host.sound("signed");
  }
  private next(): void {
    this.waiting.shift();
    // Only the end of the game needs the long pause.
    this.deaf = 500;
    if (!this.over) this.begin();
  }
  /** Leaves in the middle: everybody gets the letters that are showing. */
  finish(): void {
    while (!this.over) {
      const winner = this.waiting[0];
      if (winner && this.phase !== "thanks") this.host.done(winner, this.name);
      this.waiting.shift();
      if (!this.over) this.begin();
    }
  }

  // ---------------------------------------------------------------- time and buttons

  tick(ms: number): void {
    if (this.over) return;
    this.now += ms;
    const age = this.now - this.since;
    if (this.phase === "news") {
      if (!this.announced && age >= this.deaf) {
        this.announced = true;
        this.host.sound(this.waiting[0]?.place === 1 ? "first" : "listed");
      }
      if (age >= this.deaf + NEWS - DEAF) this.to("letters");
    } else if (this.phase === "thanks") {
      if (age >= THANKS) this.next();
    } else if (this.now - this.touched >= PATIENCE) this.sign();
    else if (this.held && this.now >= this.held.next) {
      this.held.next = this.now + REPEAT;
      this.turn(this.held.by);
    }
  }
  input({ key, down }: InputEdge): void {
    if (this.over) return;
    const by = key === "left" ? -1 : key === "right" ? 1 : 0;
    if (!down) {
      if (this.held?.by === by) this.held = null;
      return;
    }
    const age = this.now - this.since;
    if (this.phase === "news") {
      if (age >= this.deaf + 300 && (key === "launch" || key === "start")) this.to("letters");
    } else if (this.phase === "thanks") {
      if (age >= 400 && (key === "launch" || key === "start")) this.next();
    } else if (by !== 0) {
      this.turn(by);
      this.held = { by, next: this.now + HOLD };
    } else if (key === "launch" || key === "start") this.take();
  }
  /** A letter from the keyboard. Returns false when it can't be used. */
  write(letter: string): boolean {
    const c = letter.toUpperCase();
    if (this.over || this.phase !== "letters" || !LETTERS.includes(c)) return false;
    this.letters[this.at] = c;
    this.take();
    return true;
  }
  /** One step back, to correct a letter. */
  back(): void {
    if (this.over || this.phase !== "letters") return;
    this.touched = this.now;
    this.held = null;
    if (this.letters[this.at] === BACK) this.letters[this.at] = "A";
    if (this.at === 0) return;
    this.at--;
    this.host.sound("turn");
  }
  private turn(by: number): void {
    const choice = this.at > 0 ? [...LETTERS, BACK] : LETTERS;
    const i = choice.indexOf(this.letters[this.at] ?? "A");
    this.letters[this.at] = choice[(i + by + choice.length) % choice.length] ?? "A";
    this.touched = this.now;
    this.host.sound("turn");
  }
  private take(): void {
    if (this.letters[this.at] === BACK) {
      this.back();
      return;
    }
    this.touched = this.now;
    this.held = null;
    if (this.at === LENGTH - 1) {
      this.sign();
      return;
    }
    this.at++;
    this.host.sound("pick");
  }

  // ---------------------------------------------------------------- the display

  /** Nothing during the first moments, while the game says GAME OVER. */
  dots(): DotDrawing[] | null {
    const winner = this.waiting[0];
    if (!winner) return null;
    const { words, several } = this.host;
    const who = several ? `${words.player} ${winner.player}` : "";
    if (this.phase === "news") {
      if (!this.announced) return this.deaf === DEAF ? null : [middle(who, 12)];
      const title = winner.place === 1 ? words.first : words.place(winner.place);
      return [
        ...(who ? [middle(who, 0, false, 170)] : []),
        middle(title, who ? 9 : 4, title.length <= 10),
        middle(format(winner.score), who ? 25 : 23, false, 200),
      ];
    }
    if (this.phase === "thanks") {
      const place = `${winner.place}. ${this.name || "---"}`;
      return [middle(place, 2, true), middle(format(winner.score), 22, false, 200)];
    }
    const out: DotDrawing[] = [];
    const slow = Math.floor((this.now - this.touched) / 350) % 2 === 0;
    this.letters.forEach((c, i) => {
      const x = 43 + i * 16;
      const now = i === this.at;
      out.push({ t: "text", text: c, x, y: 2, big: true, level: now ? 255 : 150 });
      if (now && slow) out.push({ t: "rect", x: x - 1, y: 18, w: 12, h: 2 });
    });
    out.push({ t: "text", text: "<", x: 26, y: 6, level: 150 });
    out.push({ t: "text", text: ">", x: 98, y: 6, level: 150 });
    if (who) out.push({ t: "text", text: `P${winner.player}`, x: 2, y: 6, level: 170 });
    out.push(middle(words.hint, 24, false, 170));
    return out;
  }
}
