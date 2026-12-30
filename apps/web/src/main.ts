import { Sound } from "@bumpers/audio";
import type { InputEdge, InputKey, Physics, TableLook } from "@bumpers/format";
import { Game, STEPS_PER_SECOND } from "@bumpers/game";
import { type CameraMode, TableView } from "@bumpers/render";
import { DotDisplay } from "./dotDisplay";
import { HeldKeys } from "./heldKeys";
import { type Language, setLanguage, t } from "./i18n";
import { InitialsEntry, type Winner } from "./initials";
import { bestLine, Menu } from "./menu";
import { only } from "./menuDots";
import { allScores, rank, readScores, type Score } from "./scores";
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
/** Runs after a game with a score for the list. */
let initials: InitialsEntry | null = null;
const held = new HeldKeys((edge) => {
  if (initials) initials.input(edge);
  // The game must hear every release, but no new press while somebody writes.
  if (!initials || !edge.down) queue.push(edge);
});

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

// ------------------------------------------------------------------ high scores

/** Puts the scores of a finished game in the list at once, and asks for names. */
function gameOver(entry: TableEntry, points: readonly number[]): void {
  const key = `scores.${entry.id}`;
  const now = Date.now();
  const fresh: Score[] = points.map((score, i) => ({ score, name: "", at: now + i }));
  save(key, rank([...readScores(load<unknown>(key, [])), ...fresh.filter((s) => s.score > 0)]));
  const list = allScores(load<unknown>(key, []), entry);
  const names = load<string[]>("initials", []);
  const winners: Winner[] = fresh.flatMap(({ score, at }, i) => {
    const place = list.findIndex((s) => s.at === at) + 1;
    return place > 0 ? [{ player: i + 1, place, score, name: names[i] ?? "" }] : [];
  });
  if (winners.length === 0) return;
  held.releaseAll();
  initials = new InitialsEntry(winners, {
    several: points.length > 1,
    words: {
      first: t("iFirst"),
      place: (n) => `${t("iPlace")} ${n}`,
      player: t("iPlayer"),
      hint: t(touch ? "iTouch" : "iHint"),
    },
    done({ player }, name) {
      const saved = readScores(load<unknown>(key, []));
      for (const s of saved) if (s.at === now + player - 1) s.name = name;
      save(key, saved);
      const last = Array.from({ length: 4 }, (_, i) => load<string[]>("initials", [])[i] ?? "");
      last[player - 1] = name;
      save("initials", last);
    },
    sound(id) {
      const ids = { first: "super", listed: "award", turn: "switch", pick: "target" };
      sound.play(id === "signed" ? "save" : ids[id]);
    },
  });
}
/** Leaving the table in the middle of it keeps the letters that are showing. */
function endInitials(): void {
  initials?.finish();
  initials = null;
}

async function open(entry: TableEntry): Promise<void> {
  endInitials();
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
  endInitials();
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
/** True for somebody who plays with A and L, and not with Shift or the arrows. */
let letterFlippers = false;
/** Writes with the keyboard. Returns true when the key was used up here. */
function writeInitials(entry: InitialsEntry, e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.altKey || e.metaKey) return false;
  if (e.code === "Backspace") {
    entry.back();
    return true;
  }
  if (e.code === "Space" || [...e.key].length !== 1) return false;
  if (letterFlippers && (e.code === "KeyA" || e.code === "KeyL")) return false;
  // From the first written letter on, A and L are letters as well.
  if (entry.write(e.key)) letterFlippers = false;
  return true;
}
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
  if (initials && writeInitials(initials, e)) {
    e.preventDefault();
    return;
  }
  if (e.code === "KeyC") nextCamera();
  else if (e.code === "KeyM") {
    settings.muted = !settings.muted;
    volumes();
    saveSettings();
  } else if (e.code === "KeyT") tuning.hidden = !tuning.hidden;
  const key = KEYS[e.code];
  if (!key) return;
  e.preventDefault();
  if (!initials && (key === "left" || key === "right")) letterFlippers = e.code.startsWith("Key");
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

/** Under the title before a game: how to start, and in turn the score to beat. */
let topLine = { key: "", text: "" };
function idleLine(entry: TableEntry, phase: string, time: number): string {
  const start = t(touch ? "tapStart" : "pressStart");
  if (phase !== "attract" || Math.floor(time / 4) % 2 === 0) return start;
  const key = `${entry.id} ${Math.floor(time / 4)} ${settings.language}`;
  if (topLine.key !== key) {
    const best = allScores(load<unknown>(`scores.${entry.id}`, []), entry)[0];
    topLine = { key, text: best ? bestLine(best, 21) : "" };
  }
  return topLine.text || start;
}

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
  if (initials && !paused) {
    initials.tick(Math.min(100, now - before));
    if (initials.over) initials = null;
  }
  before = now;
  const screen = game.view();
  const over = screen.phase === "over";
  if (over && !wasOver) {
    gameOver(
      entry,
      screen.players.map((p) => p.score),
    );
  }
  wasOver = over;
  const time = now / 1000;
  const letters = initials?.dots();
  display.draw(
    paused ? menu.dots(time) : letters ? only(letters) : screen,
    [entry.title, idleLine(entry, screen.phase, time)],
    time,
  );
  const snapshot = game.snapshot();
  view.render(snapshot, time);
  if (!paused) sound.roll(snapshot.balls, game.module.table.playfield.width);
  const idle = !initials && (screen.phase === "attract" || over);
  const waiting = !initials && game.world.waitingForLaunch && screen.phase === "playing";
  actionKey = idle ? "start" : "launch";
  const extra = initials ? t("ok") : waiting ? "" : screen.launchLabel;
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
