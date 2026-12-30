import type { TableLook } from "@bumpers/format";
import { format } from "@bumpers/rules";
import { button, element } from "./element";
import { type Language, t } from "./i18n";
import { attractDots, messageDots, only } from "./menuDots";
import { allScores, newest, type Score, signed } from "./scores";
import { load, save } from "./store";
import { type TableEntry, tables } from "./tables";

/** Everything the menus need from the game. */
export interface MenuHost {
  settings: {
    volume: number;
    music: number;
    effectsOn: boolean;
    musicOn: boolean;
    muted: boolean;
    calm: boolean;
    quality: boolean;
    language: Language;
  };
  /** Saves and applies the settings. */
  apply(): void;
  setLanguage(language: Language): void;
  open(entry: TableEntry): Promise<void>;
  resume(): void;
  restart(): void;
  exit(): void;
  changeLook(id: string): void;
  /** The table that is open now, if any. */
  current(): {
    entry: TableEntry;
    looks: readonly TableLook[];
    look: string | undefined;
    /** False when nothing would be lost by leaving. */
    playing: boolean;
    score: number;
  } | null;
  click(kind: "flipper" | "target" | "taste"): void;
}
/** "BEST MAT 1,234,567", without the first word when that is too long for the display. */
export function bestLine(best: Score, room: number): string {
  const short = `${signed(best)} ${format(best.score)}`;
  const long = `${t("highest").toUpperCase()} ${short}`;
  return long.length <= room ? long : short;
}
type Sheet = "scores" | "controls" | "settings" | "look";

/**
 * Two menus built like a machine. The start menu is a row of machines with the
 * flipper buttons and the start button on the metal bar in front. The pause menu
 * is a row of lamps on the apron. Flipper keys move, launch and Enter choose.
 */
export class Menu {
  private readonly root: HTMLElement;
  private readonly host: MenuHost;
  private chosen = 0;
  /** Which of the two rows of machines is shown. */
  private kids = false;
  private sheet: Sheet | null = null;
  private loading = false;
  private error = "";
  private sure: { button: HTMLButtonElement; text: string; until: number } | null = null;

  constructor(root: HTMLElement, host: MenuHost) {
    this.root = root;
    this.host = host;
    const last = load("table", "");
    const entry = tables.find((e) => e.id === last);
    if (entry) this.select(entry);
  }

  show(error = ""): void {
    this.error = error;
    this.loading = false;
    this.sheet = null;
    this.root.hidden = false;
    this.build();
    this.focusFirst();
  }
  hide(): void {
    this.root.hidden = true;
    this.root.replaceChildren();
    this.sure = null;
  }
  /** Shows the table that was just left. */
  select(entry: TableEntry): void {
    this.kids = entry.kids;
    this.chosen = Math.max(0, this.row.indexOf(entry));
  }

  /** The dot display, as long as a menu is open. */
  dots(time: number) {
    const at = this.host.current();
    if (this.loading) return only(messageDots(this.entry.title.toUpperCase(), t("dLoading"), time));
    if (at) {
      const sub = at.playing ? format(at.score) : at.entry.title.toUpperCase();
      return only(messageDots(t("dPaused"), sub, time));
    }
    const best = this.scores(this.entry)[0];
    return only(
      attractDots(
        {
          title: this.entry.title.toUpperCase(),
          best: best ? bestLine(best, 21) : "",
          pick: t("dPick"),
          start: t("dStart"),
          calm: this.host.settings.calm,
        },
        time,
      ),
    );
  }

  private get entry(): TableEntry {
    return this.row[this.chosen] as TableEntry;
  }
  private get row(): TableEntry[] {
    return tables.filter((e) => e.kids === this.kids);
  }
  private readonly scores = (e: TableEntry) => allScores(load<unknown>(`scores.${e.id}`, []), e);

  // ---------------------------------------------------------------- keys

  /** Returns true when the key was used here. */
  key(e: KeyboardEvent): boolean {
    if (e.code === "Escape") return this.back();
    const at = e.target;
    if (at instanceof HTMLSelectElement) return false;
    const range = at instanceof HTMLInputElement && at.type === "range";
    const left = ["KeyA", "ShiftLeft", "ArrowLeft"].includes(e.code);
    const right = ["KeyL", "ShiftRight", "ArrowRight"].includes(e.code);
    const up = e.code === "ArrowUp";
    const down = e.code === "ArrowDown";
    if (range && (left || right)) return false;
    if (!this.host.current() && !this.sheet && (left || right)) {
      this.turn(left ? -1 : 1);
      return true;
    }
    if (left || right || up || down) {
      this.move(left || up ? -1 : 1);
      return true;
    }
    if ((e.code === "Enter" || e.code === "Space") && at === document.body) {
      this.first()?.click();
      return true;
    }
    return false;
  }
  /** Closes the open card, if there is one. */
  private back(): boolean {
    if (!this.sheet) return false;
    const was = this.sheet;
    this.open(null);
    this.root.querySelector<HTMLElement>(`[data-sheet="${was}"]`)?.focus();
    return true;
  }
  private stops(): HTMLElement[] {
    const area = this.root.querySelector<HTMLElement>(".card") ?? this.root;
    return [...area.querySelectorAll<HTMLElement>("button, input, select")].filter(
      (e) => !(e as HTMLButtonElement).disabled && e.tabIndex >= 0,
    );
  }
  private move(by: number): void {
    const stops = this.stops();
    const i = stops.indexOf(document.activeElement as HTMLElement);
    stops[(i + by + stops.length) % stops.length]?.focus();
    this.host.click("flipper");
  }
  private first(): HTMLElement | null {
    return this.root.querySelector<HTMLElement>("[data-first]");
  }
  private focusFirst(): void {
    this.first()?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- building

  private build(): void {
    this.sure = null;
    const paused = this.host.current() !== null;
    this.root.className = paused ? "paused" : "start";
    this.root.replaceChildren(...(paused ? this.pauseMenu() : this.startMenu()));
    if (this.sheet) this.root.append(this.card(this.sheet));
  }
  private open(sheet: Sheet | null): void {
    this.sheet = sheet;
    this.root.querySelector(".veil")?.remove();
    for (const b of this.root.querySelectorAll<HTMLElement>("[data-sheet]")) {
      b.setAttribute("aria-expanded", String(b.dataset["sheet"] === sheet));
    }
    if (!sheet) return;
    this.root.append(this.card(sheet));
    this.stops()[0]?.focus();
  }
  private opener(text: string, sheet: Sheet, className = ""): HTMLButtonElement {
    const b = button(
      text,
      () => {
        this.host.click("target");
        this.open(sheet);
      },
      className,
    );
    b.dataset["sheet"] = sheet;
    b.setAttribute("aria-expanded", "false");
    return b;
  }

  private alert(): HTMLElement[] {
    if (!this.error) return [];
    const p = element("p", this.error, "alert");
    p.setAttribute("role", "alert");
    return [p];
  }

  // ---------------------------------------------------------------- the start menu

  private turn(by: number): void {
    if (this.loading) return;
    const n = this.row.length;
    this.chosen = (this.chosen + by + n) % n;
    this.error = "";
    this.host.click("flipper");
    this.build();
    this.focusFirst();
    this.root.querySelector(".hall")?.classList.add(by < 0 ? "fromLeft" : "fromRight");
  }
  /** Walks over to the other row, back to the machine that was chosen there. */
  private walk(kids: boolean): void {
    if (this.loading || this.kids === kids) return;
    save(this.kids ? "rowKids" : "rowMain", this.entry.id);
    this.kids = kids;
    const was = load(kids ? "rowKids" : "rowMain", "");
    this.chosen = Math.max(
      0,
      this.row.findIndex((e) => e.id === was),
    );
    this.error = "";
    this.host.click("target");
    this.build();
    this.focusFirst();
  }
  private rows(): HTMLElement[] {
    if (!tables.some((e) => e.kids)) return [];
    const rows = element("div", "", "rows");
    rows.setAttribute("role", "group");
    rows.setAttribute("aria-label", t("whichTables"));
    for (const kids of [false, true]) {
      const b = button(t(kids ? "kidsTables" : "mainTables"), () => this.walk(kids));
      b.setAttribute("aria-pressed", String(kids === this.kids));
      rows.append(b);
    }
    return [rows];
  }
  private async play(): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    this.host.click("target");
    const go = this.root.querySelector<HTMLButtonElement>(".go");
    if (go) go.textContent = t("loading");
    await this.host.open(this.entry);
    this.loading = false;
  }
  /** Backglass and playfield, seen from where the player stands. */
  private machine(entry: TableEntry, place: "left" | "middle" | "right"): HTMLElement {
    const box = element("div", "", `machine ${place}`);
    const cover = entry.cover(load(`cover.${entry.id}`, 0));
    const glass = element("div", "", "glass");
    const picture = (src: string) => {
      const image = element("img");
      image.src = src;
      image.alt = "";
      image.decoding = "async";
      image.draggable = false;
      return image;
    };
    if (cover.back) glass.append(picture(cover.back));
    else glass.append(element("span", entry.title, "plain"));
    box.append(glass);
    if (place !== "middle") return box;
    const bed = element("div", "", "bed");
    const field = element("div", "", "field");
    if (cover.playfield) field.append(picture(cover.playfield));
    bed.append(field);
    box.append(bed);
    return box;
  }
  private startMenu(): HTMLElement[] {
    const { entry } = this;
    const { row } = this;
    const n = row.length;
    const heading = element("h1", "Bumpers", "hidden");
    const cover = entry.cover(load(`cover.${entry.id}`, 0));
    const glow = element("div", "", "glow");
    if (cover.back) glow.style.backgroundImage = `url("${cover.back}")`;
    const hall = element("div", "", "hall");
    const at = (by: number) => row[(this.chosen + by + n) % n] as TableEntry;
    if (n > 2) hall.append(this.machine(at(-1), "left"));
    hall.append(this.machine(entry, "middle"));
    if (n > 1) hall.append(this.machine(at(1), "right"));
    for (const [i, side] of [...hall.children].entries()) {
      if (side.classList.contains("middle")) side.addEventListener("click", () => void this.play());
      else side.addEventListener("click", () => this.turn(i === 0 ? -1 : 1));
    }

    const info = element("div", "", "info");
    info.setAttribute("aria-live", "polite");
    info.append(element("h2", entry.title), element("p", entry.about(this.host.settings.language)));
    const top = this.scores(entry)[0];
    if (top) {
      const best = element("p", `${t("highest")}: `, "best");
      best.append(element("b", signed(top)), ` ${format(top.score)}`);
      info.append(best);
    }

    const bar = element("div", "", "bar");
    const flip = (by: number, name: string) => {
      const b = button(by < 0 ? "‹" : "›", () => this.turn(by), "flip");
      b.setAttribute("aria-label", name);
      return b;
    };
    const go = button(t("start"), () => void this.play(), "go");
    go.dataset["first"] = "";
    go.setAttribute("aria-label", `${t("start")} ${entry.title}`);
    bar.append(flip(-1, t("previous")), go, flip(1, t("next")));

    const deck = element("nav", "", "deck");
    deck.append(
      this.opener(t("scores"), "scores"),
      this.opener(t("controls"), "controls"),
      this.opener(t("settings"), "settings"),
    );
    return [heading, glow, ...this.rows(), hall, info, ...this.alert(), bar, deck];
  }

  // ---------------------------------------------------------------- the pause menu

  /** Ends the game on the second press, or at once when nothing is lost. */
  private careful(text: string, run: () => void): HTMLButtonElement {
    const b = button(text, () => {
      this.host.click("target");
      const lost = this.host.current()?.playing;
      if (!lost || (this.sure?.button === b && performance.now() < this.sure.until)) {
        run();
        return;
      }
      if (this.sure) this.calmDown();
      this.sure = { button: b, text, until: performance.now() + 5000 };
      b.classList.add("sure");
      b.textContent = t("sure");
      setTimeout(() => {
        if (this.sure?.button === b) this.calmDown();
      }, 5000);
    });
    b.setAttribute("aria-live", "polite");
    return b;
  }
  private calmDown(): void {
    if (!this.sure) return;
    this.sure.button.textContent = this.sure.text;
    this.sure.button.classList.remove("sure");
    this.sure = null;
  }
  private pauseMenu(): HTMLElement[] {
    const now = this.host.current();
    if (!now) return [];
    const plate = element("div", "", "plate");
    const resume = button(t("resume"), () => this.host.resume(), "main");
    resume.dataset["first"] = "";
    const list = element("nav", "", "inserts");
    list.append(resume);
    if (now.looks.length > 1) list.append(this.opener(t("look"), "look"));
    list.append(
      this.opener(t("controls"), "controls"),
      this.opener(t("settings"), "settings"),
      this.careful(t("again"), () => this.host.restart()),
      this.careful(t("exit"), () => this.host.exit()),
    );
    plate.append(
      element("h1", t("paused")),
      element("p", now.entry.title, "where"),
      list,
      ...this.alert(),
    );
    return [plate];
  }

  // ---------------------------------------------------------------- cards

  private card(sheet: Sheet): HTMLElement {
    const veil = element("div", "", "veil");
    veil.addEventListener("click", (e) => {
      if (e.target === veil) this.back();
    });
    const card = element("section", "", `card ${sheet}`);
    const names = { scores: "scores", controls: "controls", settings: "settings", look: "look" };
    const title = element("h2", t(names[sheet] as "scores"));
    title.id = "cardTitle";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", title.id);
    const content = {
      scores: () => this.scoreCard(),
      controls: () => this.controlCard(),
      settings: () => this.settingsCard(),
      look: () => this.lookCard(),
    }[sheet]();
    card.append(
      title,
      ...content,
      button(
        t("done"),
        () => {
          this.host.click("target");
          this.back();
        },
        "done",
      ),
    );
    veil.append(card);
    return veil;
  }
  private scoreCard(): HTMLElement[] {
    const list = this.scores(this.entry);
    const where = element("p", this.entry.title, "where");
    if (list.length === 0) return [where, element("p", t("noScores"))];
    const ol = element("ol", "", "ranking");
    const last = newest(list);
    for (const s of list) {
      const li = element("li", "", s === last ? "newest" : "");
      li.append(element("b", signed(s)), element("span", format(s.score)));
      ol.append(li);
    }
    return [where, ol];
  }
  private controlCard(): HTMLElement[] {
    const keys = element("dl", "", "keys");
    for (const [caps, text] of [
      [["A", "L", "←", "→", "Shift"], t("kFlippers")],
      [[t("space"), "↓"], t("kLaunch")],
      [["Enter"], t("kStart")],
      [["Z", "X", "↑"], t("kNudge")],
      [["C"], t("camera")],
      [["T"], t("tuneLong")],
      [["M"], t("muteShort")],
      [["Esc"], t("pause")],
    ] as const) {
      const dt = element("dt");
      for (const c of caps) dt.append(element("kbd", c));
      keys.append(dt, element("dd", text));
    }
    return [keys, element("p", t("touch")), element("p", t("kInitials"))];
  }
  private lookCard(): HTMLElement[] {
    const now = this.host.current();
    if (!now) return [];
    const group = element("div", "", "looks");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-labelledby", "cardTitle");
    for (const look of now.looks) {
      const b = button("", () => {
        this.host.click("target");
        this.host.changeLook(look.id);
        this.open("look");
        this.root.querySelector<HTMLElement>('.looks [aria-checked="true"]')?.focus();
      });
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(look.id === now.look));
      if (look.art.back) {
        const image = element("img");
        image.src = look.art.back;
        image.alt = "";
        b.append(image);
      }
      b.append(element("span", look.name[this.host.settings.language]));
      group.append(b);
    }
    return [group];
  }
  private settingsCard(): HTMLElement[] {
    const { settings } = this.host;
    const toggle = (
      text: string,
      key: "effectsOn" | "musicOn" | "muted" | "calm" | "quality",
      after?: (on: boolean) => void,
    ) => {
      const label = element("label", "", "switch");
      const input = element("input");
      input.type = "checkbox";
      input.checked = settings[key];
      input.addEventListener("change", () => {
        settings[key] = input.checked;
        this.host.apply();
        after?.(input.checked);
        this.host.click(key === "effectsOn" || key === "musicOn" ? "taste" : "target");
      });
      label.append(input, element("span", text));
      return label;
    };
    /** A switch and a volume for one kind of sound. */
    const loudness = (text: string, on: "effectsOn" | "musicOn", key: "volume" | "music") => {
      const row = element("div", "", "loudness");
      const range = element("input");
      Object.assign(range, { type: "range", min: 0, max: 1, step: 0.05, value: settings[key] });
      range.setAttribute("aria-label", `${text}: ${t("level")}`);
      range.disabled = !settings[on];
      range.addEventListener("input", () => {
        settings[key] = Number(range.value);
        this.host.apply();
      });
      range.addEventListener("change", () => this.host.click("taste"));
      row.append(
        toggle(text, on, (is) => {
          range.disabled = !is;
        }),
        range,
      );
      return row;
    };
    const language = element("label", "", "language");
    const select = element("select");
    select.add(new Option("Svenska", "sv"));
    select.add(new Option("English", "en"));
    select.value = settings.language;
    select.addEventListener("change", () => {
      this.host.setLanguage(select.value as Language);
      this.build();
      this.root.querySelector<HTMLElement>(".language select")?.focus();
    });
    language.append(element("span", t("language")), select);
    return [
      loudness(t("volume"), "effectsOn", "volume"),
      loudness(t("music"), "musicOn", "music"),
      toggle(t("mute"), "muted"),
      toggle(t("calm"), "calm"),
      toggle(t("quality"), "quality"),
      language,
    ];
  }
}
