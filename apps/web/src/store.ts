/** Settings and scores on this device. Works without storage too, just without remembering. */
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`bumpers.${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(`bumpers.${key}`, JSON.stringify(value));
  } catch {
    // Private windows may refuse storage.
  }
}
/** Scores and settings follow a table that got a new name. */
export function moveKeys(renamed: Record<string, string>): void {
  for (const [old, now] of Object.entries(renamed)) {
    for (const kind of ["scores", "physics"]) {
      const kept = load<unknown>(`${kind}.${old}`, null);
      if (kept === null) continue;
      if (load<unknown>(`${kind}.${now}`, null) === null) save(`${kind}.${now}`, kept);
      try {
        localStorage.removeItem(`bumpers.${kind}.${old}`);
      } catch {
        // Nothing to clean up without storage.
      }
    }
    if (load("table", "") === old) save("table", now);
  }
}
