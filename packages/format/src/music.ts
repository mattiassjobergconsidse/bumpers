/** Music as data. The audio package turns it into sound; there are no sound files. */

export type Instrument =
  | "twang"
  | "muted"
  | "bass"
  | "theremin"
  | "organ"
  | "brass"
  | "chip"
  | "chipBass"
  | "bell"
  | "lute"
  | "flute"
  | "hurdy"
  | "clarinet"
  | "piano"
  | "upright"
  | "banjo"
  | "fiddle"
  | "musicBox"
  | "toyPiano"
  | "harpsichord"
  | "bones"
  | "marimba"
  | "accordion"
  | "synth"
  | "strings"
  | "trumpet";
export type DrumVoice =
  | "kick"
  | "snare"
  | "hat"
  | "open"
  | "tom"
  | "low"
  | "crash"
  | "clave"
  | "tabor"
  | "jingle"
  | "ride"
  | "brush"
  | "wash"
  | "spoons";

export interface Track {
  instrument: Instrument;
  /** 0 always plays. 1 and 2 join when the game gets more intense. */
  layer?: 0 | 1 | 2;
  /**
   * One string per bar: "e4:2" is a note of two sixteenths, "e3+g3+b3:4" a chord, "-:4" a rest.
   * Without ":n" a note is as long as the one before. A bar has 16 sixteenths.
   */
  bars: string[];
  gain?: number;
  /** -1 left to 1 right. */
  pan?: number;
}
export interface Drums {
  layer?: 0 | 1 | 2;
  /** Name of a pattern for each bar, or "-". */
  bars: string[];
  gain?: number;
}
export interface Song {
  bpm: number;
  /** Loops until another tune is asked for. */
  loop: boolean;
  tracks: Track[];
  drums?: Drums[];
  /** 16 characters per voice: "x" hit, "o" soft hit, "." nothing. */
  patterns?: Record<string, Partial<Record<DrumVoice, string>>>;
  /** Where the second eighth falls in the beat: 0.5 is straight, 0.64 swings. */
  swing?: number;
  /** Amount of spring reverb, 0–1. */
  reverb?: number;
  gain?: number;
}
export interface TableAudio {
  music: Record<string, Song>;
  /** Short tunes for game sounds, by sound id. They replace the standard ones. */
  sounds: Record<string, Song>;
}
