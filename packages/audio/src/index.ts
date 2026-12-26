import type { SimEvent } from "@bumpers/format";

/** All sounds are made in code; there are no sound files. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private readonly last = new Map<string, number>();
  volume = 0.6;

  /** Browsers only allow sound after a key press or a tap. */
  unlock(): void {
    if (this.context) {
      if (this.context.state === "suspended") void this.context.resume();
      return;
    }
    const context = new AudioContext({ latencyHint: "interactive" });
    const limiter = context.createDynamicsCompressor();
    const out = context.createGain();
    out.gain.value = this.volume;
    out.connect(limiter).connect(context.destination);
    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.context = context;
    this.out = out;
    this.noise = noise;
  }
  setVolume(v: number): void {
    this.volume = v;
    if (this.out) this.out.gain.value = v;
  }

  private tone(
    from: number,
    to: number,
    ms: number,
    gain: number,
    type: OscillatorType = "square",
    delay = 0,
  ): void {
    if (!this.context || !this.out) return;
    const t = this.context.currentTime + delay / 1000;
    const o = this.context.createOscillator();
    const g = this.context.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + ms / 1000);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + ms / 1000);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + ms / 1000);
  }
  private burst(frequency: number, ms: number, gain: number, q = 1): void {
    if (!this.context || !this.out || !this.noise) return;
    const t = this.context.currentTime;
    const s = this.context.createBufferSource();
    const f = this.context.createBiquadFilter();
    const g = this.context.createGain();
    s.buffer = this.noise;
    f.type = "bandpass";
    f.frequency.value = frequency;
    f.Q.value = q;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + ms / 1000);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.5, ms / 1000 + 0.02);
  }
  private tooSoon(key: string, ms: number): boolean {
    const now = this.context?.currentTime ?? 0;
    if (now - (this.last.get(key) ?? -1) < ms / 1000) return true;
    this.last.set(key, now);
    return false;
  }

  /** Mechanical noises, straight from the physics. */
  event(e: SimEvent): void {
    if (!this.context) return;
    if (e.t === "hit") {
      if (this.tooSoon(e.surface, 35)) return;
      const v = Math.min(1, e.speed / 4) ** 1.3;
      if (e.surface === "ball") this.tone(3400, 2600, 50, 0.22 * v, "triangle");
      else if (e.surface === "metal") this.burst(3800, 60, 0.3 * v, 4);
      else if (e.surface === "rubber") this.burst(420, 60, 0.5 * v, 1.2);
      else if (e.surface === "floor") this.burst(180, 90, 0.8 * v, 1);
      else this.burst(1100, 50, 0.4 * v, 2);
    } else if (e.t === "fire") {
      if (e.kind === "flipper") {
        this.burst(260, 55, 0.55, 1);
        this.tone(130, 60, 60, 0.25, "sine");
      } else if (e.kind === "bumper" || e.kind === "sling") {
        this.burst(700, 70, 0.6, 0.9);
        this.tone(190, 70, 80, 0.4, "sine");
      } else {
        this.burst(320, 110, 0.7, 0.8);
        this.tone(110, 45, 130, 0.5, "sine");
      }
    }
  }

  private notes(list: number[], step: number, gain = 0.09, type: OscillatorType = "square"): void {
    list.forEach((n, i) => {
      const f = 440 * 2 ** ((n - 69) / 12);
      this.tone(f, f, step * 1.8, gain, type, i * step);
    });
  }
  /** Game sounds asked for by the rules. Unknown names get a plain blip. */
  play(id: string): void {
    if (!this.context || this.tooSoon(`play-${id}`, 40)) return;
    switch (id) {
      case "bumper":
        this.tone(500 + Math.random() * 500, 180, 110, 0.08, "sawtooth");
        break;
      case "sling":
        this.tone(240, 420, 60, 0.05);
        break;
      case "target":
        this.notes([76, 83], 45);
        break;
      case "lane":
        this.notes([81], 70, 0.07);
        break;
      case "spinner":
        this.tone(900, 700, 30, 0.05);
        break;
      case "shot":
        this.notes([64, 71, 76], 55);
        break;
      case "combo":
        this.notes([69, 73, 76, 81], 45);
        break;
      case "award":
        this.notes([67, 71, 74, 79, 83], 60);
        break;
      case "lock":
        this.notes([55, 62, 67], 90, 0.1, "sawtooth");
        break;
      case "alarm":
        this.notes([74, 69, 74, 69, 74, 69], 95, 0.08, "sawtooth");
        break;
      case "wave":
        this.tone(140, 900, 700, 0.12, "sawtooth");
        break;
      case "saucerHit":
        this.burst(900, 180, 0.5, 0.7);
        this.tone(1200, 200, 220, 0.09, "sawtooth");
        break;
      case "explosion":
        this.burst(160, 900, 1.2, 0.5);
        this.tone(400, 35, 800, 0.2, "sawtooth");
        break;
      case "blackout":
        this.tone(420, 30, 1500, 0.2, "sawtooth");
        this.burst(2400, 200, 0.4, 3);
        break;
      case "zap":
        this.tone(1500, 500, 45, 0.025);
        break;
      case "pop":
        this.burst(700, 130, 0.35, 0.8);
        this.tone(700, 120, 130, 0.06, "sawtooth");
        break;
      case "bomb":
        this.tone(1800, 300, 260, 0.06, "sine");
        this.burst(220, 700, 1, 0.6);
        break;
      case "jackpot":
        this.notes([72, 76, 79, 84, 79, 84], 65, 0.1);
        break;
      case "super":
        this.notes([60, 64, 67, 72, 76, 79, 84, 88, 91], 60, 0.12);
        break;
      case "multiball":
        this.notes([57, 57, 64, 57, 69, 67, 64, 69, 76], 80, 0.11, "sawtooth");
        break;
      case "start":
        this.notes([60, 67, 72], 80);
        break;
      case "save":
        this.notes([72, 67, 72], 70);
        break;
      case "drain":
        this.notes([64, 60, 57, 52], 130, 0.09, "triangle");
        break;
      case "over":
        this.notes([60, 57, 53, 48], 220, 0.1, "triangle");
        break;
      case "tilt":
        this.tone(160, 50, 900, 0.25, "sawtooth");
        break;
      case "warning":
        this.tone(220, 180, 250, 0.15, "sawtooth");
        break;
      default:
        this.notes([76], 60, 0.06);
        break;
    }
  }
}
