import type { TableData } from "@bumpers/format";
import * as THREE from "three";

const PX = 3;

/** Draws the playfield surface from the table's theme, decals and lamp positions. */
export function playfieldTexture(table: TableData): THREE.CanvasTexture {
  const { width, length } = table.playfield;
  const canvas = document.createElement("canvas");
  canvas.width = width * PX;
  canvas.height = length * PX;
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  g.scale(PX, -PX);
  g.translate(0, -length);
  const base = g.createRadialGradient(
    width / 2,
    length * 0.45,
    50,
    width / 2,
    length * 0.5,
    length * 0.62,
  );
  base.addColorStop(0, table.theme.playfield);
  base.addColorStop(1, table.theme.playfieldEdge);
  g.fillStyle = base;
  g.fillRect(0, 0, width, length);
  const text = (t: string, x: number, y: number, size: number, color: string, angle = 0) => {
    g.save();
    g.translate(x, y);
    g.scale(1, -1);
    g.rotate((angle * Math.PI) / 180);
    g.font = `800 ${size}px system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = color;
    g.fillText(t, 0, 0);
    g.restore();
  };
  for (const d of table.decals) {
    if (d.kind === "poly") {
      g.beginPath();
      for (const [x, y] of d.points) g.lineTo(x, y);
      g.closePath();
      g.fillStyle = d.color;
      g.fill();
    } else if (d.kind === "circle") {
      g.beginPath();
      g.arc(d.pos[0], d.pos[1], d.radius, 0, Math.PI * 2);
      if (d.ring) {
        g.lineWidth = d.ring;
        g.strokeStyle = d.color;
        g.stroke();
      } else {
        g.fillStyle = d.color;
        g.fill();
      }
    } else text(d.text, d.pos[0], d.pos[1], d.size, d.color, d.angle);
  }
  for (const lamp of table.lamps) {
    g.save();
    g.translate(lamp.pos[0], lamp.pos[1]);
    g.rotate((-lamp.angle * Math.PI) / 180);
    lampOutline(g, lamp.shape, lamp.size + 2.2);
    g.fillStyle = "#0b0e12";
    g.fill();
    g.restore();
  }
  for (const part of table.parts) {
    if (
      part.type !== "kicker" ||
      !part.onPlayfield ||
      part.look === "shield" ||
      part.look === "tunnel"
    )
      continue;
    g.beginPath();
    g.arc(part.pos[0], part.pos[1], 16, 0, Math.PI * 2);
    g.fillStyle = "#050607";
    g.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

type Outline = Pick<
  CanvasRenderingContext2D,
  "beginPath" | "moveTo" | "lineTo" | "arc" | "closePath"
>;
export function lampOutline(g: Outline, shape: "round" | "arrow" | "bar", s: number): void {
  g.beginPath();
  if (shape === "round") g.arc(0, 0, s, 0, Math.PI * 2);
  else if (shape === "arrow") {
    g.moveTo(0, s * 1.35);
    g.lineTo(s * 0.95, -s * 0.8);
    g.lineTo(-s * 0.95, -s * 0.8);
  } else {
    const h = Math.min(9, s * 0.62);
    g.moveTo(-s, -h);
    g.lineTo(s, -h);
    g.lineTo(s, h);
    g.lineTo(-s, h);
  }
  g.closePath();
}

/** Lamp label on a transparent background. */
export function labelTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  // As large as fits inside a round lamp.
  let size = 44;
  do {
    size -= 2;
    g.font = `800 ${size}px system-ui, sans-serif`;
  } while (size > 14 && g.measureText(label).width > 88);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#101010";
  // A light edge keeps the word readable while the lamp is off.
  g.strokeStyle = "rgba(255,255,255,0.3)";
  g.lineWidth = 4;
  g.lineJoin = "round";
  g.strokeText(label, 64, 34);
  g.fillText(label, 64, 34);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,0.75)");
  r.addColorStop(0.35, "rgba(255,255,255,0.28)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** Rings for the face of a target. */
export function bullseyeTexture(color: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  for (const [r, c] of [
    [46, "#15100f"],
    [42, "#fff6dc"],
    [29, color],
    [15, "#fff6dc"],
    [7, "#15100f"],
  ] as const) {
    g.beginPath();
    g.arc(48, 48, r, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
