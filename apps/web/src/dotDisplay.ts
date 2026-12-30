import type { DisplayView, DotDrawing } from "@bumpers/format";
import { format } from "@bumpers/rules";

/** 5 × 7 letters: five columns per character, lowest bit at the top. */
export const FONT: Record<string, string> = {
  "0": "3E5149453E",
  "1": "00427F4000",
  "2": "4261514946",
  "3": "2141454B31",
  "4": "1814127F10",
  "5": "2745454539",
  "6": "3C4A494930",
  "7": "0171090503",
  "8": "3649494936",
  "9": "064949291E",
  A: "7E1111117E",
  B: "7F49494936",
  C: "3E41414122",
  D: "7F4141221C",
  E: "7F49494941",
  F: "7F09090901",
  G: "3E4149497A",
  H: "7F0808087F",
  I: "00417F4100",
  J: "2040413F01",
  K: "7F08142241",
  L: "7F40404040",
  M: "7F020C027F",
  N: "7F0408107F",
  O: "3E4141413E",
  P: "7F09090906",
  Q: "3E4151215E",
  R: "7F09192946",
  S: "4649494931",
  T: "01017F0101",
  U: "3F4040403F",
  V: "1F2040201F",
  W: "3F4038403F",
  X: "6314081463",
  Y: "0708700807",
  Z: "6151494543",
  Å: "7816151678",
  Ä: "7D1211127D",
  Ö: "3D4242423D",
  "-": "0808080808",
  "<": "0814224100",
  "←": "081C2A0808",
  _: "4040404040",
  ">": "0041221408",
  ",": "0050300000",
  ".": "0060600000",
  ":": "0036360000",
  "+": "08083E0808",
  "·": "0000080000",
  "!": "00005F0000",
  "?": "0201510906",
  "/": "2010080402",
  "'": "0005030000",
  "×": "2214081422",
};
const W = 128;
const H = 32;

/** The orange dot-matrix display, 128 × 32. */
export class DotDisplay {
  private readonly dots = new Uint8Array(W * H);
  private readonly g: CanvasRenderingContext2D;
  private readonly canvas: HTMLCanvasElement;
  private shown = "";

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.g = canvas.getContext("2d") as CanvasRenderingContext2D;
  }

  /** Centred, unless `left` says where to begin. */
  private text(text: string, y: number, tall: boolean, level = 255, left?: number): void {
    const chars = [...text.toUpperCase()].slice(0, 21);
    const wide = tall && chars.length * 12 <= W;
    const sx = wide ? 2 : 1;
    const sy = tall ? 2 : 1;
    let x = left ?? Math.round((W - chars.length * 6 * sx + sx) / 2);
    for (const c of chars) {
      const glyph = FONT[c];
      if (glyph) {
        for (let col = 0; col < 5; col++) {
          const bits = Number.parseInt(glyph.slice(col * 2, col * 2 + 2), 16);
          for (let row = 0; row < 7; row++) {
            if (!(bits & (1 << row))) continue;
            for (let a = 0; a < sx; a++) {
              for (let b = 0; b < sy; b++) {
                const px = x + col * sx + a;
                const py = y + row * sy + b;
                if (px >= 0 && px < W && py >= 0 && py < H) this.dots[py * W + px] = level;
              }
            }
          }
        }
      }
      x += 6 * sx;
    }
  }

  private picture(list: readonly DotDrawing[]): void {
    const dot = (x: number, y: number, level: number) => {
      const px = Math.round(x);
      const py = Math.round(y);
      if (px >= 0 && px < W && py >= 0 && py < H) this.dots[py * W + px] = level;
    };
    for (const d of list) {
      const level = d.level ?? 255;
      if (d.t === "text") this.text(d.text, d.y, d.big ?? false, level, d.x);
      else if (d.t === "rect") {
        for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) dot(d.x + x, d.y + y, level);
      } else {
        d.rows.forEach((row, y) => {
          for (let x = 0; x < row.length; x++) if (row[x] === "#") dot(d.x + x, d.y + y, level);
        });
      }
    }
  }

  draw(view: DisplayView, idle: [string, string], time: number): void {
    const flash = Math.floor(time * 2) % 2 === 0;
    const key = JSON.stringify([view, idle, flash]);
    if (key === this.shown) return;
    this.shown = key;
    this.canvas.setAttribute(
      "aria-label",
      view.players.map((p) => format(p.score)).join(" / ") || idle[0],
    );
    this.dots.fill(0);
    const player = view.players[view.current];
    if (view.phase === "attract" || !player) {
      this.text(idle[0], 4, true);
      if (flash) this.text(idle[1], 22, false);
    } else if (view.title) {
      this.text(view.title, view.sub ? 3 : 9, true);
      this.text(view.sub, 21, false);
    } else if (view.picture) this.picture(view.picture);
    else {
      this.text(format(player.score), 1, true);
      this.text(view.sub, 17, false, flash ? 255 : 170);
      const who = view.players.length > 1 ? `PLAYER ${view.current + 1} · ` : "";
      const save = view.ballSave && flash ? " · SAVE" : "";
      this.text(`${who}BALL ${player.ball}${save}`, 25, false, 130);
    }
    this.paint();
  }

  private paint(): void {
    const { g } = this;
    const s = this.canvas.width / W;
    g.fillStyle = "#0d0603";
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    for (const [low, high, color] of [
      [0, 0, "#241006"],
      [1, 150, "#a34a12"],
      [151, 200, "#d9691c"],
      [201, 255, "#ff9238"],
    ] as const) {
      g.fillStyle = color;
      g.beginPath();
      for (let i = 0; i < this.dots.length; i++) {
        const v = this.dots[i] as number;
        if (v < low || v > high) continue;
        const x = (i % W) * s + s / 2;
        const y = Math.floor(i / W) * s + s / 2;
        g.moveTo(x + s * 0.4, y);
        g.arc(x, y, s * 0.4, 0, Math.PI * 2);
      }
      g.fill();
    }
  }
}
