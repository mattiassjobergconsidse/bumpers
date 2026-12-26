import type { InputEdge } from "@bumpers/format";
import { expect, it } from "vitest";
import { HeldKeys } from "../apps/web/src/heldKeys";

function setup() {
  const edges: InputEdge[] = [];
  return { edges, keys: new HeldKeys((e) => edges.push(e)) };
}
const up = (key: InputEdge["key"]): InputEdge => ({ key, down: false });

it("lets both flippers go when Windows reports only one Shift release", () => {
  const { edges, keys } = setup();
  keys.press("ShiftRight", "right");
  keys.press("ShiftLeft", "left");
  keys.release("ShiftLeft");
  keys.checkShift(false);
  expect(edges.slice(2)).toEqual([up("left"), up("right")]);
});
it("keeps a flipper up while the other Shift is still down", () => {
  const { edges, keys } = setup();
  keys.press("ShiftRight", "right");
  keys.checkShift(true);
  expect(edges).toHaveLength(1);
});
it("does not let go of flippers held with other keys", () => {
  const { edges, keys } = setup();
  keys.press("ArrowLeft", "left");
  keys.checkShift(false);
  expect(edges).toHaveLength(1);
});
it("holds a flipper until every key on it is let go", () => {
  const { edges, keys } = setup();
  keys.press("KeyA", "left");
  keys.press("ArrowLeft", "left");
  keys.release("KeyA");
  expect(edges).toHaveLength(1);
  keys.release("ArrowLeft");
  expect(edges).toEqual([{ key: "left", down: true }, up("left")]);
});
it("lets everything go at once", () => {
  const { edges, keys } = setup();
  keys.press("KeyA", "left");
  keys.press("touch-1", "right");
  keys.releaseAll();
  expect(edges.slice(2)).toEqual([up("left"), up("right")]);
});
