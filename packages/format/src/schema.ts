import * as z from "zod";

/** Table files use millimetres and degrees. Origin: lower-left corner of the playfield. */
const vec2 = z.tuple([z.number(), z.number()]);
const vec3 = z.tuple([z.number(), z.number(), z.number()]);
const id = z.string().min(1);

export const materialSchema = z.enum(["metal", "rubber", "wood", "plastic"]);
export type Material = z.infer<typeof materialSchema>;

/** Physics values. Every one can be overridden per table and changed live in the tuning panel. */
export const physicsSchema = z.object({
  slopeDeg: z.number().default(6.5),
  /** Loss from rolling, m/s². */
  rollingDrag: z.number().default(0.06),
  floorFriction: z.number().default(0.2),
  /** Bounce of each material at low speed (0–1). */
  bounceMetal: z.number().default(0.4),
  bounceRubber: z.number().default(0.72),
  bounceWood: z.number().default(0.35),
  bouncePlastic: z.number().default(0.45),
  /** How quickly bounce drops with impact speed: e = e0 / (1 + falloff · v). */
  bounceFalloff: z.number().default(0.18),
  wallFriction: z.number().default(0.15),
  flipperBounce: z.number().default(0.62),
  flipperBounceFalloff: z.number().default(0.35),
  flipperFriction: z.number().default(0.5),
  /** Time for a full flipper stroke, ms. Shorter = stronger. */
  flipperStrokeMs: z.number().default(23),
  flipperReturnMs: z.number().default(60),
  /** Rotational inertia of flipper + plunger, kg·m². Lower = softer when a ball hits it. */
  flipperInertia: z.number().default(0.0011),
  rampDrag: z.number().default(0.12),
  nudgeStrength: z.number().default(0.28),
});
export type Physics = z.infer<typeof physicsSchema>;

/** Parts stand on the playfield, or on the deck with this id. */
const onDeck = { deck: id.optional() };

const wall = z.object({
  type: z.literal("wall"),
  ...onDeck,
  id: id.optional(),
  /** Points of a polyline. */
  path: z.array(vec2).min(2),
  closed: z.boolean().default(false),
  radius: z.number().default(2),
  height: z.number().default(38),
  material: materialSchema.default("metal"),
  /** Hidden walls collide but are not drawn. */
  hidden: z.boolean().default(false),
});
const arc = z.object({
  type: z.literal("arc"),
  ...onDeck,
  id: id.optional(),
  center: vec2,
  arcRadius: z.number().positive(),
  /** Degrees counter-clockwise from the +x axis. */
  from: z.number(),
  to: z.number(),
  radius: z.number().default(2),
  height: z.number().default(38),
  material: materialSchema.default("metal"),
});
const post = z.object({
  type: z.literal("post"),
  ...onDeck,
  id: id.optional(),
  pos: vec2,
  radius: z.number().default(5),
  height: z.number().default(30),
  material: materialSchema.default("rubber"),
});
const flipper = z.object({
  type: z.literal("flipper"),
  ...onDeck,
  id,
  side: z.enum(["left", "right"]),
  /** Which button moves it, if not the one on its own side. */
  button: z.enum(["left", "right"]).optional(),
  pos: vec2,
  /** Pivot centre to tip centre. */
  length: z.number().default(64),
  baseRadius: z.number().default(11),
  tipRadius: z.number().default(6.5),
  /** Angle at rest, degrees from horizontal (negative = tip hangs down). */
  restDeg: z.number().default(-30),
  strokeDeg: z.number().default(50),
});
const popBumper = z.object({
  type: z.literal("popBumper"),
  ...onDeck,
  id,
  pos: vec2,
  radius: z.number().default(24),
  /** Outgoing speed, m/s. */
  strength: z.number().default(1.35),
  switch: id,
});
const slingshot = z.object({
  type: z.literal("slingshot"),
  id,
  /** Triangle: the kicking face runs from a to b, c is the outer corner. */
  a: vec2,
  b: vec2,
  c: vec2,
  strength: z.number().default(1.5),
  switch: id,
});
const target = z.object({
  type: z.literal("target"),
  ...onDeck,
  id,
  a: vec2,
  b: vec2,
  switch: id,
  /** Throws the ball back at this speed, m/s. */
  kick: z.number().default(0),
  /** Hinged: balls going this way push it aside. The coils "lower" and "raise" take it away and back. */
  pass: vec2.optional(),
  color: z.string().optional(),
});
const dropTarget = z.object({
  type: z.literal("dropTarget"),
  ...onDeck,
  id,
  a: vec2,
  b: vec2,
  switch: id,
  color: z.string().optional(),
});
/**
 * Targets that a motor can move out of the way: a bank that sinks, a drawbridge
 * that folds down, a portcullis that lifts, or a crocodile that pops up.
 */
const targetBank = z.object({
  type: z.literal("targetBank"),
  ...onDeck,
  id,
  a: vec2,
  b: vec2,
  switches: z.array(id).min(1),
  moveMs: z.number().default(700),
  look: z
    .enum(["bank", "drawbridge", "portcullis", "croc", "gong", "head", "model"])
    .default("bank"),
  /** Out of the way from the start. */
  lowered: z.boolean().default(false),
  color: z.string().optional(),
});
const rollover = z.object({
  type: z.literal("rollover"),
  ...onDeck,
  id,
  pos: vec2,
  /** Half size of the sensing area. */
  size: vec2.default([14, 10]),
  switch: id,
  hidden: z.boolean().default(false),
});
/** One-way gate. The coil "enable" opens it in both directions. */
const gate = z.object({
  type: z.literal("gate"),
  ...onDeck,
  id,
  a: vec2,
  b: vec2,
  /** Direction in which balls may pass. */
  pass: vec2,
  /** A log is a bridge: it lies across the lane while the gate is closed. */
  look: z.enum(["wire", "log"]).default("wire"),
});
const spinner = z.object({
  type: z.literal("spinner"),
  ...onDeck,
  id,
  a: vec2,
  b: vec2,
  switch: id,
  /** Hangs above the ball until the coil "lower"; "raise" lifts it again. */
  raised: z.boolean().default(false),
  color: z.string().optional(),
});
/** A target that travels to and fro along a groove. It ducks when it is hit; "raise" and "lower" move it,
 * and "disable" makes it stand still. */
const roamer = z.object({
  type: z.literal("roamer"),
  id,
  path: z.array(vec2).min(2),
  radius: z.number().default(13),
  /** Millimetres per second. */
  speed: z.number().default(90),
  switch: id,
  look: z.enum(["mole", "hand", "model"]).default("mole"),
  color: z.string().optional(),
});
/** A disc that spins when it is hit: the harder, the longer. It reports every quarter of a turn. */
const reel = z.object({
  type: z.literal("reel"),
  ...onDeck,
  id,
  pos: vec2,
  radius: z.number().default(30),
  switch: id,
  color: z.string().optional(),
});
/** A ball that can only move a little. Hitting it passes the blow on to whatever is behind it. */
const captiveBall = z.object({
  type: z.literal("captiveBall"),
  id,
  pos: vec2,
  /** Which way it is knocked. */
  direction: vec2,
  travel: z.number().default(26),
  switch: id,
});
/** A hole or scoop that holds a ball until its coil fires. */
const kicker = z.object({
  type: z.literal("kicker"),
  ...onDeck,
  id,
  pos: vec2,
  captureRadius: z.number().default(15),
  switch: id,
  enabled: z.boolean().default(true),
  /** False for a kicker that only gets balls from a ramp diverter. */
  onPlayfield: z.boolean().default(true),
  /** A magnet holds the ball in sight; a hole hides it. A shield is a sign that swings out over a lane
   * while the kicker is enabled, and throws the ball back. A tunnel is out of sight behind something,
   * and brings back balls that fell in there by itself. */
  look: z.enum(["hole", "magnet", "shield", "tunnel"]).default("hole"),
  color: z.string().optional(),
  /**
   * Swings to and fro and throws the ball the way it points when it fires, instead of the velocity in
   * `eject`. The coil "<id>.0" lets it swing, "<id>.1" holds it at the first stop, and so on.
   */
  aim: z
    .object({
      /** Degrees counter-clockwise from the +x axis. */
      from: z.number(),
      to: z.number(),
      periodMs: z.number().default(2000),
      /** Metres per second along the table, and straight up. */
      speed: z.number(),
      up: z.number().default(0),
      stops: z.array(z.number()).default([]),
      /** What it looks like: a cannon on a rail, or a round magnet with a mark. */
      look: z.enum(["cannon", "disc"]).default("cannon"),
    })
    .optional(),
  eject: z.union([
    /** Metres per second. */
    z.object({
      velocity: vec3,
      jitter: z.number().default(0.05),
      /** Where the ball comes out, if not where it went in (a tunnel under the playfield). */
      from: vec2.optional(),
      /** Lifted this high first, to clear a rail beside the hole. */
      lift: z.number().default(0),
    }),
    z.object({ ramp: id, at: z.number(), speed: z.number() }),
  ]),
});
const ramp = z.object({
  type: z.literal("ramp"),
  id,
  /** Centre line; a smooth curve is drawn through the points. First point = entrance. */
  path: z.array(vec3).min(2),
  width: z.number().default(48),
  /** From this fraction of the length the ramp is drawn as a wire rail. */
  wireFrom: z.number().default(1),
  /** Switches along the ramp, at fractions of its length. */
  switches: z.array(z.object({ at: z.number(), switch: id })).default([]),
  /** When its coil is enabled, balls reaching `at` drop into a kicker. */
  diverter: z.object({ id, at: z.number(), to: id }).optional(),
  /**
   * What the end of the ramp leads to, instead of the playfield: another ramp or a kicker. The coil
   * "<id>.0" turns it to the first, "<id>.1" to the second and so on.
   */
  exits: z
    .object({ id, to: z.array(z.object({ part: id, at: z.number().default(0) })).min(1) })
    .optional(),
  color: z.string().optional(),
  /** Drawn as a suspension bridge between these fractions of the length. */
  bridge: z.tuple([z.number(), z.number()]).optional(),
  /** A plate at the entrance that lifts while the diverter is on: the ball goes under the ramp. */
  flap: z.boolean().default(false),
});
const plunger = z.object({
  type: z.literal("plunger"),
  id,
  pos: vec2,
  mode: z.enum(["manual", "auto"]).default("manual"),
  /** Full-strength launch speed, m/s. */
  speed: z.number().default(3),
  switch: id.optional(),
});
const drain = z.object({ type: z.literal("drain"), id, y: z.number() });
/** A small playfield above the big one. A ball that rolls over its edge falls down. With a negative
 * height it lies below, under a window in the playfield. */
const deck = z.object({
  type: z.literal("deck"),
  id,
  outline: z.array(vec2).min(3),
  /** Height of its surface. */
  z: z.number(),
  color: z.string().optional(),
});
/** Visual only. */
const decor = z.object({
  type: z.literal("decor"),
  id: id.optional(),
  shape: z.enum([
    "saucer",
    "box",
    "dome",
    "figure",
    "building",
    "crab",
    "lighthouse",
    "boat",
    "castle",
    "catapult",
    "dragon",
    "stairs",
    "kettle",
    "butler",
    "shed",
    "scarecrow",
    "bucket",
    "rex",
    "pedalCar",
    "blocks",
    "babies",
    "mansion",
    "crypt",
    "chest",
    "gargoyle",
    "badger",
    "mast",
    "hatch",
    "wristRadio",
    "sloth",
    "wagon",
    "spider",
    "kite",
    "head",
    "cabin",
    "shotgun",
    "bareTree",
    "oldCar",
    "openBook",
    /** A sculpture: see `models` in the looks of the table. */
    "model",
  ]),
  pos: vec3,
  size: vec3,
  color: z.string().default("#888888"),
  metal: z.number().min(0).max(1).default(0.05),
  /** Shakes while this lamp is on. */
  shakeWith: id.optional(),
  /** Lamps, top floor first. A building loses a floor for each one that is lit;
   * a castle sinks when its only lamp is lit. */
  floors: z.array(id).default([]),
  /** Degrees; 0 looks at the player. */
  turn: z.number().default(0),
  /** Turns with these exits of a ramp, or by itself with the coils "<id>.0", "<id>.1" and so on:
   * one angle for each. */
  follows: z.object({ id, angles: z.array(z.number()).min(1) }).optional(),
});

export const partSchema = z.discriminatedUnion("type", [
  wall,
  arc,
  post,
  flipper,
  popBumper,
  slingshot,
  target,
  dropTarget,
  targetBank,
  rollover,
  gate,
  spinner,
  roamer,
  reel,
  captiveBall,
  kicker,
  ramp,
  plunger,
  drain,
  deck,
  decor,
]);
export type Part = z.infer<typeof partSchema>;
export type PartOf<T extends Part["type"]> = Extract<Part, { type: T }>;

export const lampSchema = z.object({
  id,
  pos: vec2,
  shape: z.enum(["round", "arrow", "bar"]).default("round"),
  size: z.number().default(9),
  /** Rotation in degrees; 0 points up the table. */
  angle: z.number().default(0),
  color: z.string().default("#ffd76a"),
  ...onDeck,
  label: z.string().optional(),
});
export type Lamp = z.infer<typeof lampSchema>;

const decal = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("poly"), points: z.array(vec2).min(3), color: z.string() }),
  z.object({
    kind: z.literal("circle"),
    pos: vec2,
    radius: z.number(),
    color: z.string(),
    ring: z.number().optional(),
  }),
  z.object({
    kind: z.literal("text"),
    pos: vec2,
    text: z.string(),
    size: z.number(),
    color: z.string(),
    angle: z.number().default(0),
  }),
]);

export const tableSchema = z.object({
  formatVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9-]+$/, "use lower-case letters, digits and hyphens"),
  title: z.string(),
  description: z.string().default(""),
  /** The same in Swedish. */
  descriptionSv: z.string().optional(),
  /** Shown under its own heading in the menu. */
  kids: z.boolean().default(false),
  /** Made-up scores to beat, for a list that is still empty. */
  startScores: z
    .array(
      z.object({
        name: z.string().regex(/^[A-ZÅÄÖ0-9]{1,3}$/, "one to three capital letters or digits"),
        score: z.number().int().positive(),
      }),
    )
    .max(10)
    .default([]),
  era: z.enum(["em", "solidState", "dmd", "video"]),
  playfield: z.object({
    width: z.number().positive(),
    length: z.number().positive(),
    /** Width of the plate in front of the drain; the shooter lanes lie to the right of it. */
    apron: z.number().positive().default(474),
  }),
  ball: z.object({ diameter: z.number(), massG: z.number() }).default({ diameter: 27, massG: 80 }),
  physics: physicsSchema.partial().default({}),
  theme: z
    .object({
      playfield: z.string().default("#20303c"),
      playfieldEdge: z.string().default("#101820"),
      wall: z.string().default("#b9c4cc"),
      accent: z.string().default("#ff8a3c"),
      rubber: z.string().default("#e8e4d8"),
      flipper: z.string().default("#f5f2e8"),
      cabinet: z.string().default("#2f8f4e"),
    })
    .prefault({}),
  parts: z.array(partSchema),
  lamps: z.array(lampSchema).default([]),
  decals: z.array(decal).default([]),
});
export type TableData = z.infer<typeof tableSchema>;
