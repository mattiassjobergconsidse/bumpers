/** The only things physics, rules, graphics and sound say to each other. */

export type InputKey =
  "left" | "right" | "launch" | "start" | "nudgeLeft" | "nudgeRight" | "nudgeUp";
export interface InputEdge {
  key: InputKey;
  down: boolean;
}

export type SimEvent =
  | { t: "switch"; id: string; closed: boolean }
  | { t: "hit"; surface: "metal" | "rubber" | "wood" | "plastic" | "ball" | "floor"; speed: number }
  | { t: "fire"; part: string; kind: "flipper" | "bumper" | "sling" | "kicker" | "plunger" }
  | { t: "drain" }
  | { t: "tiltWarning" }
  | { t: "tilt" };

export type LampMode = "off" | "on" | "blink" | "fast";

export type Command =
  | { t: "lamp"; id: string; mode: LampMode }
  /** Kickers: fire. Banks: raise/lower. Drop targets: raise. Gates, diverters, kickers: enable/disable. */
  | { t: "coil"; id: string; action: "fire" | "enable" | "disable" | "raise" | "lower" }
  | { t: "flippers"; on: boolean }
  | { t: "serveBall"; auto: boolean }
  | { t: "launch" }
  | { t: "ballSearch" }
  | { t: "sound"; id: string }
  | { t: "clearBalls" };

export interface BallSnapshot {
  id: number;
  x: number;
  y: number;
  z: number;
  /** True while a kicker holds the ball out of sight. */
  hidden: boolean;
}
/** Read-only picture of the machine, in millimetres. */
export interface SimSnapshot {
  balls: BallSnapshot[];
  /** Flippers: 0–1 of the stroke. Banks and drop targets: 0 up – 1 down. Others: 1 just hit – 0. */
  parts: Record<string, number>;
}

export interface PlayerView {
  score: number;
  ball: number;
}
export interface DisplayView {
  phase: "attract" | "playing" | "bonus" | "over";
  players: PlayerView[];
  current: number;
  title: string;
  sub: string;
  ballSave: boolean;
  tilted: boolean;
}
