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
