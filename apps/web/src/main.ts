import { Sound } from "@bumpers/audio";
import type { InputEdge, InputKey, Physics, TableLook } from "@bumpers/format";
import { Game, STEPS_PER_SECOND } from "@bumpers/game";
import { type CameraMode, TableView } from "@bumpers/render";
import { DotDisplay } from "./dotDisplay";
import { HeldKeys } from "./heldKeys";
import { type Language, setLanguage, t } from "./i18n";
import { Menu } from "./menu";
import { load, save } from "./store";
import { type TableEntry, tables } from "./tables";
import { buildTuning } from "./tuning";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const action = $<HTMLButtonElement>("action");
const tuning = $("tuning");
const display = new DotDisplay($<HTMLCanvasElement>("display"));
const sound = new Sound();
const touch = matchMedia("(pointer: coarse)").matches;

const defaults = {
  volume: 0.6,
  music: 0.5,
  effectsOn: true,
  musicOn: true,
  muted: false,
  calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
  quality: !touch,
  language: "sv" as Language,
  camera: "player" as CameraMode,
};
// Settings saved by an older version lack the newer ones.
const settings = { ...defaults, ...load<Partial<typeof defaults>>("settings", {}) };
setLanguage(settings.language);
const volumes = () =>
  sound.setVolumes(
    settings.effectsOn ? settings.volume : 0,
    settings.musicOn ? settings.music : 0,
    settings.muted,
  );
volumes();
sound.sleep(true);
const saveSettings = () => save("settings", settings);

interface Session {
  entry: TableEntry;
  game: Game;
  view: TableView;
  look: TableLook | undefined;
}
let session: Session | null = null;
let paused = true;
let speed = 1;
let queue: InputEdge[] = [];
const held = new HeldKeys((edge) => queue.push(edge));

// ------------------------------------------------------------------ tables

/** A disposed WebGL canvas can't be reused, so each view gets a new one. */
function makeView(game: Game, look: TableLook | undefined): TableView {
  session?.view.dispose();
  const canvas = document.createElement("canvas");
  $("view").replaceWith(canvas);
  canvas.id = "view";
  canvas.tabIndex = -1;
  const view = new TableView(canvas, game.module.table, { highQuality: settings.quality, look });
  view.reducedMotion = settings.calm;
  view.setCamera(settings.camera);
  bindTouch(canvas);
  return view;
}
/** Repaints the table in the middle of a game. The game itself is not touched. */
function changeLook(id: string): void {
  if (!session) return;
  const { entry, game } = session;
  const look = game.module.looks.find((l) => l.id === id);
  save(`look.${entry.id}`, id);
  save(`cover.${entry.id}`, look ? game.module.looks.indexOf(look) : 0);
  const view = makeView(game, look);
  for (const [lamp, mode] of Object.entries(game.rules.state.lamps)) view.setLamp(lamp, mode);
  view.setLights(game.rules.state.lights);
  session = { entry, game, view, look };
}

async function open(entry: TableEntry): Promise<void> {
  try {
    const module = await entry.load();
    const game = new Game(module, `${Date.now()}`);
    const wanted = load(`look.${entry.id}`, "");
    const look = module.looks.find((l) => l.id === wanted) ?? module.looks[0];
    const view = makeView(game, look);
    const standard: Physics = { ...game.world.physics };
    Object.assign(game.world.physics, load<Partial<Physics>>(`physics.${entry.id}`, {}));
    speed = 1;
    buildTuning(tuning, entry.id, game.world.physics, standard, settings.language, (s) => {
      speed = s;
    });
    session = { entry, game, view, look };
    sound.setTable(entry.id, module.audio);
    held.releaseAll();
    queue = [];
    save("table", entry.id);
    save(`cover.${entry.id}`, look ? module.looks.indexOf(look) : 0);
    location.hash = `/table/${entry.id}`;
    resume();
    $("view").focus();
  } catch (error) {
    console.error(error);
    menu.show(`${t("failed")}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
function pause(): void {
  if (!session || paused) return;
  paused = true;
  sound.sleep(true);
  held.releaseAll();
  $("corner").hidden = true;
  tuning.hidden = true;
  menu.show();
}
function resume(): void {
  paused = false;
  sound.sleep(false);
  menu.hide();
  $("corner").hidden = false;
  before = performance.now();
}

// ------------------------------------------------------------------ menus

function labels(): void {
  $("camera").textContent = t("camera");
  $("tune").textContent = t("tune");
  $("pause").textContent = t("pause");
}
/** Back to the start menu. The canvas goes away with the table. */
function exit(): void {
  if (!session) return;
  menu.select(session.entry);
  session.view.dispose();
  const canvas = document.createElement("canvas");
  $("view").replaceWith(canvas);
  canvas.id = "view";
  session = null;
  sound.setMusic("");
  held.releaseAll();
  queue = [];
  for (const id of ["corner", "action", "tuning"]) $(id).hidden = true;
  history.replaceState(null, "", location.pathname + location.search);
  menu.show();
}
const menu = new Menu($("menu"), {
  settings,
  apply() {
    if (session) session.view.reducedMotion = settings.calm;
    document.documentElement.classList.toggle("calm", settings.calm);
    volumes();
    saveSettings();
  },
  setLanguage(language) {
    settings.language = language;
    setLanguage(language);
    saveSettings();
    labels();
  },
  open,
  resume,
  restart() {
    if (session) void open(session.entry);
  },
  exit,
  changeLook,
  current() {
    if (!session) return null;
    const { state } = session.game.rules;
    const playing = state.phase === "playing" || state.phase === "bonus";
    return {
      entry: session.entry,
      looks: session.game.module.looks,
      look: session.look?.id,
      playing,
      score: state.players[state.current]?.score ?? 0,
    };
  },
  click(kind) {
    if (kind === "taste") sound.preview();
    else sound.tick(kind);
  },
});

// ------------------------------------------------------------------ keyboard and touch

const KEYS: Record<string, InputKey> = {
  KeyA: "left",
  KeyL: "right",
  ShiftLeft: "left",
  ArrowLeft: "left",
  ShiftRight: "right",
  ArrowRight: "right",
  Space: "launch",
  ArrowDown: "launch",
  Enter: "start",
  KeyZ: "nudgeRight",
  KeyX: "nudgeLeft",
  ArrowUp: "nudgeUp",
};
addEventListener("keydown", (e) => {
  held.checkShift(e.shiftKey);
  if (e.repeat && !(e.target instanceof HTMLInputElement)) {
    if (KEYS[e.code] && !paused) e.preventDefault();
    return;
  }
  sound.unlock();
  if (paused) {
    if (menu.key(e)) e.preventDefault();
    else if (e.code === "Escape" && session) resume();
    return;
  }
  if (e.code === "Escape") {
    pause();
    return;
  }
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if (e.code === "KeyC") nextCamera();
  else if (e.code === "KeyM") {
    settings.muted = !settings.muted;
    volumes();
    saveSettings();
  } else if (e.code === "KeyT") tuning.hidden = !tuning.hidden;
  const key = KEYS[e.code];
  if (!key) return;
  e.preventDefault();
  held.press(e.code, key);
});
addEventListener("keyup", (e) => {
  held.release(e.code);
  held.checkShift(e.shiftKey);
});
addEventListener("pointermove", (e) => held.checkShift(e.shiftKey));

function bindTouch(canvas: HTMLCanvasElement): void {
  const fingers = new Map<number, { y: number; at: number; done: boolean }>();
  canvas.addEventListener("pointerdown", (e) => {
    sound.unlock();
    canvas.setPointerCapture(e.pointerId);
    if (paused) return;
    fingers.set(e.pointerId, { y: e.clientY, at: e.timeStamp, done: false });
    held.press(`touch-${e.pointerId}`, e.clientX < innerWidth / 2 ? "left" : "right");
  });
  canvas.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId);
    if (!f || f.done || e.timeStamp - f.at > 300 || f.y - e.clientY < 70) return;
    f.done = true;
    held.press("swipe", "nudgeUp");
    held.release("swipe");
  });
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    held.release(`touch-${e.pointerId}`);
  };
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}
let actionKey: "start" | "launch" = "start";
action.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  action.setPointerCapture(e.pointerId);
  sound.unlock();
  if (!paused) held.press("action", actionKey);
});
for (const type of ["pointerup", "pointercancel"] as const) {
  action.addEventListener(type, () => held.release("action"));
}

function nextCamera(): void {
  const order: CameraMode[] = ["player", "low", "top"];
  settings.camera = order[(order.indexOf(settings.camera) + 1) % order.length] as CameraMode;
  session?.view.setCamera(settings.camera);
  saveSettings();
}
// These buttons must not keep the focus, or the space bar would press them.
for (const [id, run] of [
  ["camera", nextCamera],
  [
    "tune",
    () => {
      tuning.hidden = !tuning.hidden;
    },
  ],
  ["pause", pause],
] as const) {
  $(id).addEventListener("click", () => {
    run();
    $(id).blur();
  });
}
addEventListener("resize", () => session?.view.resize());
addEventListener("blur", () => held.releaseAll());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});

// ------------------------------------------------------------------ the loop

let before = performance.now();
let owed = 0;
let wasOver = false;

function frame(now: number): void {
  requestAnimationFrame(frame);
  if (!session) {
    display.draw(menu.dots(now / 1000), ["", ""], now / 1000);
    return;
  }
  const { game, view, entry } = session;
  if (!paused) {
    owed += ((now - before) / 1000) * STEPS_PER_SECOND * speed;
    // After a stall the game loses time instead of racing to catch up.
    if (owed > 60) owed = 60;
    while (owed >= 1) {
      owed--;
      const { events, commands } = game.step(queue);
      if (queue.length > 0) queue = [];
      for (const e of events) {
        sound.event(e, game.module.table.playfield.width);
        if (e.t === "fire" && e.kind === "bumper") view.bump(0.12);
      }
      for (const c of commands) {
        if (c.t === "music") sound.setMusic(c.id, c.level);
        else if (c.t === "lamp") view.setLamp(c.id, c.mode);
        else if (c.t === "lights") view.setLights(c.level);
        else if (c.t === "sound") {
          sound.play(c.id);
          if (c.id === "explosion" || c.id === "multiball") view.bump(1);
        }
      }
    }
  }
  before = now;
  const screen = game.view();
  const over = screen.phase === "over";
  if (over && !wasOver) {
    const scores = load<number[]>(`scores.${entry.id}`, []);
    for (const p of screen.players) if (p.score > 0) scores.push(p.score);
    save(`scores.${entry.id}`, scores.sort((a, b) => b - a).slice(0, 10));
  }
  wasOver = over;
  const time = now / 1000;
  display.draw(
    paused ? menu.dots(time) : screen,
    [entry.title, touch ? t("tapStart") : t("pressStart")],
    time,
  );
  const snapshot = game.snapshot();
  view.render(snapshot, time);
  if (!paused) sound.roll(snapshot.balls, game.module.table.playfield.width);
  const idle = screen.phase === "attract" || over;
  const waiting = game.world.waitingForLaunch && screen.phase === "playing";
  actionKey = idle ? "start" : "launch";
  const extra = waiting ? "" : screen.launchLabel;
  action.hidden = paused || !(idle || waiting || extra);
  const label = extra || t(idle ? "start" : "launch");
  if (action.textContent !== label) action.textContent = label;
}

labels();
document.documentElement.classList.toggle("calm", settings.calm);
menu.show();
requestAnimationFrame(frame);
const wanted = tables.find((e) => location.hash === `#/table/${e.id}`);
if (wanted) void open(wanted);
if (import.meta.env.DEV) Object.assign(globalThis, { bumpers: () => session, bumpersSound: sound });
