/** The only things physics, rules, graphics and sound say to each other. */

export type InputKey =
  "left" | "right" | "launch" | "start" | "nudgeLeft" | "nudgeRight" | "nudgeUp";
export interface InputEdge {
  key: InputKey;
  down: boolean;
}

export type SimEvent =
  | { t: "switch"; id: string; closed: boolean }
  | {
      t: "hit";
      surface: "metal" | "rubber" | "wood" | "plastic" | "ball" | "floor";
      speed: number;
      /** Millimetres from the left. */
      x?: number;
    }
  | {
      t: "fire";
      part: string;
      kind: "flipper" | "flipperDown" | "bumper" | "sling" | "kicker" | "plunger";
      x?: number;
    }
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
  /** The ball in this kicker stays in the machine as a locked ball. */
  | { t: "lock"; id: string }
  /** Locked balls come out again one by one. Missing ones come from the plunger. */
  | { t: "release"; id: string; count: number }
  /** So many locked balls belong to the player who is up now. */
  | { t: "stored"; id: string; count: number }
  /** Pushes balls that may be stuck: all of them, or only this one. */
  | { t: "ballSearch"; ball?: number }
  /** Takes a ball that cannot get loose and launches it again. */
  | { t: "rescue"; ball: number }
  /** "combo+3" plays "combo" three steps higher. */
  | { t: "sound"; id: string }
  /** Which tune should play, and how intense it is (0–2). "" is silence. */
  | { t: "music"; id: string; level: number }
  | { t: "clearBalls" }
  /** General light over the table: 1 is normal, 0 is dark. Lamps are not affected. */
  | { t: "lights"; level: number };

export interface BallSnapshot {
  id: number;
  x: number;
  y: number;
  z: number;
  /** True while a kicker holds the ball out of sight. */
  hidden: boolean;
  /** Metres per second. */
  speed: number;
  /** What it rolls on. */
  on: "floor" | "ramp" | "wire" | "air";
}
/** Read-only picture of the machine, in millimetres. */
export interface SimSnapshot {
  balls: BallSnapshot[];
  /** Flippers: 0–1 of the stroke. Banks and drop targets: 0 up – 1 down. Others: 1 just hit – 0. */
  parts: Record<string, number>;
}

/** How a table is painted and lit. A table can offer several; the player picks one. */
/** A sculpture made by tools/paint/mesh.py, and the colour of each of its materials. */
export interface ModelLook {
  url: string;
  colors: Record<number, string>;
  /** Materials that shine by themselves. */
  glow?: readonly number[];
  /** Largest width, depth and height in millimetres. Without it, the size of the part. */
  size?: readonly [number, number, number];
  /** Degrees; 0 looks at the player. */
  turn?: number;
  /** 0 dull – 1 wet. */
  shine?: number;
}
export interface TableLook {
  id: string;
  name: { sv: string; en: string };
  /** Addresses of the pictures. Missing ones are left out or drawn in plain colours. */
  art: {
    /** The playfield, and the plastics above it. Both cover the whole playfield. */
    playfield?: string;
    plastics?: string;
    /** Picture standing behind the table. */
    back?: string;
    /** One strip per ramp in `ramps`, side by side, entrance at the bottom. */
    ramps?: string;
    bumperCap?: string;
    apron?: string;
    /** Inside of the cabinet walls. */
    side?: string;
  };
  colors: {
    cabinet: string;
    wood: string;
    metal: string;
    accent: string;
    rubber: string;
    flipper: string;
    flipperBand: string;
    /** Edge of the plastics. */
    edge: string;
    bumper: string;
    bumperGlow: string;
    saucerRim: string;
    saucerDome: string;
    /** Warm or cold light from the small bulbs under the plastics. */
    bulbs: string;
  };
  light: {
    key: string;
    keyStrength: number;
    ambient: number;
    exposure: number;
    /** How strongly lamps glow, and how much the artwork is lit from behind. */
    lamps: number;
    art: number;
  };
  /** Colours of single parts and lamps, by id. */
  parts?: Record<string, string>;
  lamps?: Record<string, string>;
  /** Sculpted figures instead of the built-in ones, by the id of their part. */
  models?: Record<string, ModelLook>;
  /** Extra plastics: outlines in millimetres, and height above the playfield. */
  plates?: { points: [number, number][]; z: number }[];
  /** Order of the ramps in the ramp picture. */
  ramps?: string[];
}

/** Pictures on the 128 × 32 dot display. Levels: up to 150 dim, up to 200 medium, above that bright. */
export type DotDrawing =
  /** One string per row; "#" is a lit dot. */
  | { t: "sprite"; rows: readonly string[]; x: number; y: number; level?: number }
  | { t: "rect"; x: number; y: number; w: number; h: number; level?: number }
  | { t: "text"; text: string; x: number; y: number; big?: boolean; level?: number };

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
  /** Fills the display instead of the score, while there is no message. */
  picture: DotDrawing[] | null;
  /** What the launch button does right now apart from launching, or "". */
  launchLabel: string;
}
