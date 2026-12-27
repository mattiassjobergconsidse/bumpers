import type { Song } from "@bumpers/format";
import { renderEffect } from "./effects";
import { type Rendered, render } from "./synth";

export type Job =
  | { kind: "song"; key: string; song: Song; sampleRate: number }
  | { kind: "effect"; key: string; id: string; sampleRate: number };
export type Done =
  | { kind: "song"; key: string; song: Rendered }
  | { kind: "effect"; key: string; variants: Float32Array[]; sampleRate: number }
  | { kind: "error"; key: string; message: string };

export function work(job: Job): Done {
  try {
    if (job.kind === "song") {
      return { kind: "song", key: job.key, song: render(job.song, job.sampleRate) };
    }
    const variants = renderEffect(job.id, job.sampleRate);
    return { kind: "effect", key: job.key, variants, sampleRate: job.sampleRate };
  } catch (error) {
    return { kind: "error", key: job.key, message: String(error) };
  }
}

// Only when it really runs as a worker, not when a test imports it.
const scope = globalThis as unknown as {
  document?: unknown;
  importScripts?: unknown;
  onmessage: ((e: MessageEvent<Job>) => void) | null;
  postMessage(data: Done, transfer: Transferable[]): void;
  WorkerGlobalScope?: unknown;
};
if (scope.WorkerGlobalScope && !scope.document) {
  scope.onmessage = (e) => {
    const done = work(e.data);
    const transfer: Transferable[] = [];
    if (done.kind === "effect") transfer.push(...done.variants.map((v) => v.buffer as ArrayBuffer));
    if (done.kind === "song") {
      for (const [l, r] of done.song.layers) {
        transfer.push(l.buffer as ArrayBuffer, r.buffer as ArrayBuffer);
      }
    }
    scope.postMessage(done, transfer);
  };
}
