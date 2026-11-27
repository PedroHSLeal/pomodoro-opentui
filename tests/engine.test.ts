import { describe, expect, test } from "bun:test";
import {
  arrange,
  collides,
  firstFreeSpot,
  moveStep,
  placeAt,
  readingOrder,
  resizeStep,
  type Placement,
} from "../src/shell/grid/engine";

const p = (
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
): Placement => ({
  id,
  x,
  y,
  w,
  h,
});

const byId = (items: Placement[], id: string) =>
  items.find((i) => i.id === id)!;

function noOverlaps(items: Placement[]) {
  for (const a of items) {
    for (const b of items) {
      if (a !== b) expect(collides(a, b)).toBe(false);
    }
  }
}

describe("arrange", () => {
  test("floats widgets up, leaving no holes", () => {
    const out = arrange([
      p("a", 0, 5, 6, 4),
      p("b", 6, 9, 6, 4),
      p("c", 0, 20, 12, 3),
    ]);
    expect(byId(out, "a").y).toBe(0);
    expect(byId(out, "b").y).toBe(0);
    expect(byId(out, "c").y).toBe(4);
    noOverlaps(out);
  });

  test("pushes overlapping widgets down", () => {
    const out = arrange([p("a", 0, 0, 12, 4), p("b", 0, 2, 12, 4)]);
    expect(byId(out, "b").y).toBe(4);
  });
});

describe("moveStep", () => {
  const stacked = [p("a", 0, 0, 12, 4), p("b", 0, 4, 12, 6)];

  test("down swaps with the widget below", () => {
    const out = moveStep(stacked, "a", "down", 12);
    expect(readingOrder(out)).toEqual(["b", "a"]);
    expect(byId(out, "a").y).toBe(6);
  });

  test("up swaps with the widget above", () => {
    expect(readingOrder(moveStep(stacked, "b", "up", 12))).toEqual(["b", "a"]);
  });

  test("does nothing at the edges", () => {
    expect(moveStep(stacked, "a", "up", 12)).toBe(stacked);
    expect(moveStep(stacked, "a", "right", 12)).toBe(stacked);
  });

  test("right pushes a neighbour in the way down, left lets it back up", () => {
    const side = [p("a", 0, 0, 6, 4), p("b", 6, 0, 6, 4)];
    const out = moveStep(side, "a", "right", 12);
    expect(byId(out, "a")).toMatchObject({ x: 1, y: 0 });
    expect(byId(out, "b").y).toBe(4);
    noOverlaps(out);
    expect(byId(moveStep(out, "a", "left", 12), "b").y).toBe(0);
  });
});

describe("resizeStep", () => {
  const limits = { minW: 2, minH: 3 };

  test("respects the limits and the last column", () => {
    const items = [p("a", 6, 0, 6, 4)];
    expect(resizeStep(items, "a", "right", 12, limits)).toBe(items);
    expect(resizeStep(items, "a", "left", 12, limits)[0]!.w).toBe(5);
    const once = resizeStep(items, "a", "up", 12, limits);
    expect(resizeStep(once, "a", "up", 12, limits)[0]!.h).toBe(3);
  });

  test("growing pushes the widget below down", () => {
    const items = [p("a", 0, 0, 12, 4), p("b", 0, 4, 12, 4)];
    const out = resizeStep(items, "a", "down", 12, { minW: 1, minH: 1 });
    expect(byId(out, "b").y).toBe(5);
  });
});

describe("placeAt", () => {
  test("dropping on top of a widget goes before it", () => {
    const items = [
      p("a", 0, 0, 12, 4),
      p("b", 0, 4, 12, 4),
      p("c", 0, 8, 12, 4),
    ];
    const out = placeAt(items, "c", { x: 0, y: 0, w: 12, h: 4 }, 12);
    expect(readingOrder(out)).toEqual(["c", "a", "b"]);
  });

  test("dragging down onto a widget goes after it", () => {
    const items = [p("a", 0, 0, 12, 4), p("b", 0, 4, 12, 4)];
    const out = placeAt(items, "a", { x: 0, y: 4, w: 12, h: 4 }, 12);
    expect(readingOrder(out)).toEqual(["b", "a"]);
  });

  test("clamps into the grid", () => {
    const out = placeAt(
      [p("a", 0, 0, 4, 4)],
      "a",
      { x: 10, y: 0, w: 4, h: 4 },
      12,
    );
    expect(out[0]!.x).toBe(8);
  });
});

test("firstFreeSpot finds a gap beside a widget, else below", () => {
  expect(firstFreeSpot([p("a", 0, 0, 6, 4)], 6, 3, 12)).toEqual({
    x: 6,
    y: 0,
    w: 6,
    h: 3,
  });
  expect(firstFreeSpot([p("a", 0, 0, 8, 4)], 6, 3, 12)).toEqual({
    x: 0,
    y: 4,
    w: 6,
    h: 3,
  });
});
