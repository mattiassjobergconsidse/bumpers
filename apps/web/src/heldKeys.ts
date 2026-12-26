import type { InputEdge, InputKey } from "@bumpers/format";

/**
 * Remembers every key and finger that is down, and tells the game when a control changes. A
 * control stays pressed until everything that holds it has been let go.
 */
export class HeldKeys {
  private readonly down = new Map<string, InputKey>();
  private readonly report: (edge: InputEdge) => void;

  constructor(report: (edge: InputEdge) => void) {
    this.report = report;
  }

  private isDown(key: InputKey): boolean {
    return [...this.down.values()].includes(key);
  }
  press(source: string, key: InputKey): void {
    if (this.down.has(source)) return;
    const already = this.isDown(key);
    this.down.set(source, key);
    if (!already) this.report({ key, down: true });
  }
  release(source: string): void {
    const key = this.down.get(source);
    if (!key) return;
    this.down.delete(source);
    if (!this.isDown(key)) this.report({ key, down: false });
  }
  /**
   * Windows reports only one release when both Shift keys were down, which left a flipper stuck
   * up. Every key and pointer event says whether any Shift is down; when none is, let both go.
   */
  checkShift(shiftIsDown: boolean): void {
    if (shiftIsDown) return;
    this.release("ShiftLeft");
    this.release("ShiftRight");
  }
  releaseAll(): void {
    for (const source of [...this.down.keys()]) this.release(source);
  }
}
