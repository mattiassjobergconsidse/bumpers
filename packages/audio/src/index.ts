import type { BallSnapshot, SimEvent, TableAudio } from "@bumpers/format";
import { effectIds, ROLLS } from "./effects";
import { STANDARD } from "./standard";
import type { Done, Job } from "./worker";

/** Music and small tunes sound like an old film, so they need fewer samples. */
const MUSIC_RATE = 24000;
const EFFECT_RATE = 44100;
const MUSIC_TOP = 0.35;

interface Tune {
  buffers: AudioBuffer[];
  loop: boolean;
  beat: number;
}
interface Playing {
  key: string;
  tune: Tune;
  startedAt: number;
  out: GainNode;
  layers: GainNode[];
  sources: AudioBufferSourceNode[];
}

/** Sounds that push the music down for a moment, and for how many seconds. */
const LOUD: Record<string, number> = {
  jackpot: 0.9,
  super: 1.4,
  multiball: 1.4,
  explosion: 0.9,
  award: 0.8,
  lock: 0.7,
  bomb: 0.8,
  tilt: 1.5,
  drain: 1.5,
  blackout: 1.6,
  alarm: 0.8,
  wave: 0.9,
};
const GAINS: Record<string, number> = { zap: 0.35, target: 0.7, lane: 0.7, pop: 0.6, wave: 0.6 };

/**
 * Plays the machine's noises, the game's sounds and the music. Everything is worked out from
 * numbers in a background worker when the table opens, so there is nothing to download.
 */
export class Sound {
  private context: AudioContext | null = null;
  private effects: GainNode | null = null;
  private music: GainNode | null = null;
  private duck: GainNode | null = null;
  private worker: Worker | null = null;
  private readonly noises = new Map<string, AudioBuffer[]>();
  private readonly tunes = new Map<string, Tune>();
  private readonly turn = new Map<string, number>();
  private readonly last = new Map<string, number>();
  private readonly rolls = new Map<
    string,
    { source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode }
  >();
  private wanted = { id: "", level: 0 };
  private playing: Playing | null = null;
  private table = "";
  private asleep = false;
  private tasting: ReturnType<typeof setTimeout> | undefined;
  private volumes = { effects: 0.6, music: 0.5, muted: false };
  /** For tests: what has been asked for. */
  readonly missing = new Set<string>();

  constructor() {
    for (const id of effectIds())
      this.ask({ kind: "effect", key: id, id, sampleRate: EFFECT_RATE });
    for (const [id, song] of Object.entries(STANDARD)) {
      this.ask({ kind: "song", key: `sound/${id}`, song, sampleRate: MUSIC_RATE });
    }
  }

  private ask(job: Job): void {
    if (typeof Worker === "undefined" || typeof AudioBuffer === "undefined") return;
    if (!this.worker) {
      this.worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (e: MessageEvent<Done>) => this.receive(e.data);
      this.worker.onerror = (e) => console.error("The sound worker stopped", e.message);
    }
    this.worker.postMessage(job);
  }
  private receive(done: Done): void {
    if (done.kind === "error") {
      console.error(`Sound ${done.key}: ${done.message}`);
      return;
    }
    const buffer = (channels: Float32Array[], sampleRate: number) => {
      const b = new AudioBuffer({
        length: channels[0]?.length ?? 1,
        numberOfChannels: channels.length,
        sampleRate,
      });
      for (const [i, c] of channels.entries()) b.copyToChannel(c as Float32Array<ArrayBuffer>, i);
      return b;
    };
    if (done.kind === "effect") {
      this.noises.set(
        done.key,
        done.variants.map((v) => buffer([v], done.sampleRate)),
      );
      return;
    }
    const { layers, sampleRate, loop, beat } = done.song;
    this.tunes.set(done.key, { buffers: layers.map((l) => buffer(l, sampleRate)), loop, beat });
    if (done.key === this.key(this.wanted.id)) this.change();
  }

  /** Makes the table's own music and sounds. Music of the table before is forgotten. */
  setTable(id: string, audio: TableAudio | undefined): void {
    this.setMusic("");
    this.wanted = { id: "", level: 0 };
    if (id === this.table) return;
    for (const key of this.tunes.keys()) if (!key.startsWith("sound/")) this.tunes.delete(key);
    this.table = id;
    if (!audio) return;
    const { waiting, main, ...others } = audio.music;
    // The first tunes to be heard are made first.
    const songs = { waiting, main, ...others };
    for (const [name, song] of Object.entries(audio.sounds)) {
      this.ask({ kind: "song", key: `${id}/sound/${name}`, song, sampleRate: MUSIC_RATE });
    }
    for (const [name, song] of Object.entries(songs)) {
      if (song) this.ask({ kind: "song", key: this.key(name), song, sampleRate: MUSIC_RATE });
    }
  }
  private key(music: string): string {
    return `${this.table}/music/${music}`;
  }

  /** Browsers only allow sound after a key press or a tap. */
  unlock(): void {
    if (this.context) {
      if (this.context.state === "suspended" && !this.asleep) void this.context.resume();
      return;
    }
    const context = new AudioContext({ latencyHint: "interactive" });
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    limiter.connect(context.destination);
    this.effects = context.createGain();
    this.music = context.createGain();
    this.duck = context.createGain();
    this.effects.connect(limiter);
    this.music.connect(this.duck).connect(limiter);
    this.context = context;
    this.applyVolumes();
    if (this.asleep) void context.suspend();
    this.change();
  }
  /** Silence while the game is paused; everything goes on where it stopped. */
  sleep(asleep: boolean): void {
    this.asleep = asleep;
    this.applyVolumes();
    if (!this.context) return;
    if (asleep) void this.context.suspend();
    else void this.context.resume();
  }
  /** A short taste of the volumes while the game is paused. */
  preview(): void {
    this.wake(1600, () => {
      this.noise("bumper", 0.6, 0);
      this.play("shot");
    });
  }
  /** One machine noise for the menus, without waking the music. */
  tick(noise: "flipper" | "target"): void {
    this.wake(350, () => {
      if (this.music) this.music.gain.value = 0;
      this.noise(noise, noise === "flipper" ? 0.5 : 0.35, 0);
    });
  }
  private wake(ms: number, run: () => void): void {
    this.unlock();
    if (!this.context || !this.asleep) return;
    void this.context.resume().then(() => {
      if (!this.asleep) return;
      this.applyVolumes();
      this.asleep = false;
      run();
      this.asleep = true;
    });
    clearTimeout(this.tasting);
    this.tasting = setTimeout(() => {
      if (this.asleep) void this.context?.suspend();
    }, ms);
  }
  setVolumes(effects: number, music: number, muted: boolean): void {
    this.volumes = { effects, music, muted };
    this.applyVolumes();
  }
  private applyVolumes(): void {
    const { effects, music, muted } = this.volumes;
    // Hearing is not linear: squaring makes the slider feel even.
    if (this.effects) this.effects.gain.value = muted ? 0 : effects ** 2 * 2.2;
    // Music stays faint behind the machine, even with its slider at the top.
    if (this.music) this.music.gain.value = muted ? 0 : music ** 2 * MUSIC_TOP;
  }

  private tooSoon(key: string, ms: number): boolean {
    const now = this.context?.currentTime ?? 0;
    if (now - (this.last.get(key) ?? -1) < ms / 1000) return true;
    this.last.set(key, now);
    return false;
  }
  private start(buffer: AudioBuffer, gain: number, pan: number, rate = 1): void {
    if (!this.context || !this.effects) return;
    const source = this.context.createBufferSource();
    const g = this.context.createGain();
    const p = this.context.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    g.gain.value = gain;
    p.pan.value = pan;
    source.connect(g).connect(p).connect(this.effects);
    source.start();
  }
  /** One of the variants, never the same twice in a row, and never exactly the same pitch. */
  private noise(id: string, gain: number, pan: number): void {
    const list = this.noises.get(id);
    if (!list) return;
    const step = list.length > 2 ? 1 + Math.floor(Math.random() * (list.length - 1)) : 1;
    const turn = ((this.turn.get(id) ?? 0) + step) % list.length;
    this.turn.set(id, turn);
    const buffer = list[turn];
    if (buffer) this.start(buffer, gain, pan, 0.96 + Math.random() * 0.08);
  }

  /** Noises straight from the physics. `width` is the playfield's width in millimetres. */
  event(e: SimEvent, width: number): void {
    if (!this.context) return;
    const x = "x" in e && e.x !== undefined ? e.x : width / 2;
    const pan = Math.max(-1, Math.min(1, (x / width) * 2 - 1)) * 0.65;
    if (e.t === "hit") {
      if (this.tooSoon(e.surface, 30)) return;
      const v = Math.min(1, e.speed / 4) ** 1.2;
      if (v > 0.012) this.noise(e.surface, 0.75 * v, pan);
    } else if (e.t === "fire") {
      const loud = {
        flipper: 0.5,
        flipperDown: 0.28,
        bumper: 0.6,
        sling: 0.6,
        kicker: 0.6,
        plunger: 0.7,
      };
      this.noise(e.kind, loud[e.kind], pan);
    } else if (e.t === "switch") {
      if (e.closed && !this.tooSoon("switch", 25)) this.noise("switch", 0.25, pan);
    } else if (e.t === "drain") this.noise("drain", 0.6, 0);
  }

  /** Game sounds asked for by the rules. "combo+3" is the combo sound three steps higher. */
  play(name: string): void {
    const [id = "", up] = name.split("+");
    if (!this.context || this.asleep || this.tooSoon(`play-${id}`, 40)) return;
    const rate = 2 ** ((Math.min(6, Number(up ?? 0)) * 2) / 12);
    const tune = this.tunes.get(`${this.table}/sound/${id}`) ?? this.tunes.get(`sound/${id}`);
    const gain = GAINS[id] ?? 1;
    const buffer = tune?.buffers[0] ?? this.noises.get(id)?.[0];
    if (buffer) this.start(buffer, gain, 0, rate);
    else if (!this.noises.has(id)) this.missing.add(id);
    const seconds = LOUD[id];
    if (seconds && this.duck) {
      const t = this.context.currentTime;
      const g = this.duck.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0.38, t, 0.02);
      g.setTargetAtTime(1, t + seconds, 0.25);
    }
  }

  // ---------------------------------------------------------------- music

  setMusic(id: string, level = 0): void {
    const same = this.wanted.id === id;
    this.wanted = { id, level };
    if (same && this.playing?.key === this.key(id)) this.fadeLayers(0.5);
    else this.change();
  }
  private fadeLayers(seconds: number): void {
    const { context, playing } = this;
    if (!context || !playing) return;
    playing.layers.forEach((g, i) => {
      const goal = i <= this.wanted.level || !playing.tune.loop ? 1 : 0;
      g.gain.cancelScheduledValues(context.currentTime);
      g.gain.setTargetAtTime(goal, context.currentTime, seconds / 3);
    });
  }
  /** Goes over to the wanted tune on the next beat of the one that plays. */
  private change(): void {
    const { context, music } = this;
    if (!context || !music) return;
    const key = this.key(this.wanted.id);
    if (this.playing?.key === key) return;
    const tune = this.tunes.get(key);
    if (!tune && this.wanted.id !== "") {
      // Not made yet; receive() calls again. The old tune goes on until then.
      return;
    }
    const now = context.currentTime + 0.02;
    let at = now;
    const old = this.playing;
    if (old) {
      if (tune) {
        const { beat } = old.tune;
        at = old.startedAt + Math.ceil((now - old.startedAt) / beat) * beat;
        if (at < now) at = now;
      }
      const fade = tune ? 0.03 : 0.35;
      old.out.gain.cancelScheduledValues(context.currentTime);
      old.out.gain.setTargetAtTime(0, at, fade);
      for (const s of old.sources) s.stop(at + fade * 8);
      this.playing = null;
    }
    if (!tune) return;
    const out = context.createGain();
    out.connect(music);
    const layers: GainNode[] = [];
    const sources = tune.buffers.map((buffer, i) => {
      const source = context.createBufferSource();
      const g = context.createGain();
      source.buffer = buffer;
      source.loop = tune.loop;
      g.gain.value = i <= this.wanted.level || !tune.loop ? 1 : 0;
      source.connect(g).connect(out);
      source.start(at);
      layers.push(g);
      return source;
    });
    const last = sources.at(-1);
    if (last) last.onended = () => out.disconnect();
    this.playing = { key, tune, startedAt: at, out, layers, sources };
  }

  // ---------------------------------------------------------------- rolling balls

  /** Call once per picture. */
  roll(balls: readonly BallSnapshot[], width: number): void {
    const { context, effects } = this;
    if (!context || !effects || this.asleep) return;
    const now = context.currentTime;
    ROLLS.forEach((id, k) => {
      const surface = (["floor", "ramp", "wire"] as const)[k];
      let loud = 0;
      let fast = 0;
      let side = 0;
      for (const b of balls) {
        if (b.hidden || b.on !== surface) continue;
        const v = Math.min(1, b.speed / 3);
        loud += v * v;
        side += v * v * ((b.x / width) * 2 - 1);
        fast = Math.max(fast, v);
      }
      let node = this.rolls.get(id);
      if (!node) {
        const buffer = this.noises.get(id)?.[0];
        if (!buffer || loud === 0) return;
        const source = context.createBufferSource();
        const gain = context.createGain();
        const pan = context.createStereoPanner();
        source.buffer = buffer;
        source.loop = true;
        gain.gain.value = 0;
        source.connect(gain).connect(pan).connect(effects);
        source.start();
        node = { source, gain, pan };
        this.rolls.set(id, node);
      }
      const base = { floor: 0.4, ramp: 0.55, wire: 0.45 }[surface ?? "floor"];
      node.gain.gain.setTargetAtTime(Math.min(1, Math.sqrt(loud)) * base, now, 0.03);
      if (loud > 0) {
        node.source.playbackRate.setTargetAtTime(0.55 + fast * 0.9, now, 0.05);
        node.pan.pan.setTargetAtTime(
          Math.max(-0.65, Math.min(0.65, (side / loud) * 0.65)),
          now,
          0.05,
        );
      }
    });
  }
}
