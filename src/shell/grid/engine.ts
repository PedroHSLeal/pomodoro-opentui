/**
 * Grid engine (plan 01, "Placement rules"): pure functions over placements.
 *
 * Model: widgets are placed one by one in reading order (y, then x); each one
 * floats up as high as it fits below the widgets placed before it. So the
 * grid never has holes, and a widget dropped onto others pushes them down.
 *
 * A moved widget takes part in that order at its target row. When it shares
 * the row with another widget, `tie` decides who goes first: "before" pushes
 * the other one down, "after" lets the other one float up first (this is how
 * a widget moving down swaps with the one below it).
 */

export type Cell = { x: number; y: number; w: number; h: number };
export type Placement = Cell & { id: string };
export type Tie = "before" | "after";

export type Move = { id: string; cell: Cell; tie: Tie };

export function collides(a: Cell, b: Cell): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  );
}

/** Keeps a cell inside `columns` (w first, then x). */
export function clampCell(cell: Cell, columns: number): Cell {
  const w = Math.min(columns, Math.max(1, cell.w));
  return {
    x: Math.min(columns - w, Math.max(0, cell.x)),
    y: Math.max(0, cell.y),
    w,
    h: Math.max(1, cell.h),
  };
}

/** Places `items` without holes; `move` puts one item at a target cell. */
export function arrange(items: Placement[], move?: Move): Placement[] {
  const rank = (p: Placement) =>
    p.id === move?.id ? (move.tie === "before" ? -1 : 1) : 0;

  const ordered = items
    .map((p, index) => ({
      item: p.id === move?.id ? { ...p, ...move.cell } : p,
      index,
    }))
    .sort(
      (a, b) =>
        a.item.y - b.item.y ||
        rank(a.item) - rank(b.item) ||
        a.item.x - b.item.x ||
        a.index - b.index,
    )
    .map(({ item }) => item);

  const placed: Placement[] = [];
  for (const item of ordered) {
    placed.push({ ...item, y: highestFreeRow(item, placed) });
  }
  return placed;
}

/** Same as `arrange` without a move: float everything up. */
export function compact(items: Placement[]): Placement[] {
  return arrange(items);
}

/** The highest row where `cell` fits among `placed` (keeps its x and w). */
function highestFreeRow(cell: Cell, placed: Placement[]): number {
  const rows = [0, ...placed.map((p) => p.y + p.h)].sort((a, b) => a - b);
  for (const y of rows) {
    if (!placed.some((p) => collides({ ...cell, y }, p))) return y;
  }
  // Unreachable: the row below the lowest widget is always free.
  return rows[rows.length - 1] ?? 0;
}

/** Height of the grid in rows. */
export function gridHeight(items: Placement[]): number {
  return Math.max(0, ...items.map((p) => p.y + p.h));
}

/** The first spot (top to bottom, left to right) where a w×h widget fits. */
export function firstFreeSpot(
  items: Placement[],
  w: number,
  h: number,
  columns: number,
): Cell {
  const width = Math.min(w, columns);
  const rows = [0, ...items.map((p) => p.y + p.h)].sort((a, b) => a - b);
  for (const y of rows) {
    for (let x = 0; x + width <= columns; x++) {
      const cell = { x, y, w: width, h };
      if (!items.some((p) => collides(cell, p))) return cell;
    }
  }
  return { x: 0, y: gridHeight(items), w: width, h };
}

/** Reading order (y, then x): the order focus cycles in. */
export function readingOrder(items: Placement[]): string[] {
  return [...items].sort((a, b) => a.y - b.y || a.x - b.x).map((p) => p.id);
}

export type Direction = "up" | "down" | "left" | "right";

/**
 * Keyboard move by one step. Left/right shift one column; up/down swap with
 * the nearest widget above/below that shares a column. Returns the input
 * unchanged when there is nowhere to go.
 */
export function moveStep(
  items: Placement[],
  id: string,
  direction: Direction,
  columns: number,
): Placement[] {
  const item = items.find((p) => p.id === id);
  if (!item) return items;

  if (direction === "left" || direction === "right") {
    const x = item.x + (direction === "left" ? -1 : 1);
    if (x < 0 || x + item.w > columns) return items;
    return arrange(items, { id, cell: { ...item, x }, tie: "before" });
  }

  const sharesColumn = (p: Placement) =>
    p.id !== id && p.x < item.x + item.w && item.x < p.x + p.w;

  if (direction === "up") {
    const above = items
      .filter((p) => sharesColumn(p) && p.y < item.y)
      .sort((a, b) => b.y - a.y)[0];
    if (!above) return items;
    return arrange(items, { id, cell: { ...item, y: above.y }, tie: "before" });
  }

  const below = items
    .filter((p) => sharesColumn(p) && p.y > item.y)
    .sort((a, b) => a.y - b.y)[0];
  if (!below) return items;
  return arrange(items, { id, cell: { ...item, y: below.y }, tie: "after" });
}

export type SizeLimits = { minW: number; minH: number };

/**
 * Keyboard resize by one step: right/left grow/shrink the width, down/up the
 * height. Never below the limits or past the last column.
 */
export function resizeStep(
  items: Placement[],
  id: string,
  direction: Direction,
  columns: number,
  limits: SizeLimits,
): Placement[] {
  const item = items.find((p) => p.id === id);
  if (!item) return items;

  const delta = {
    right: { w: 1, h: 0 },
    left: { w: -1, h: 0 },
    down: { w: 0, h: 1 },
    up: { w: 0, h: -1 },
  }[direction];

  const w = Math.min(columns - item.x, Math.max(limits.minW, item.w + delta.w));
  const h = Math.max(limits.minH, item.h + delta.h);
  if (w === item.w && h === item.h) return items;

  return arrange(items, { id, cell: { ...item, w, h }, tie: "before" });
}

/** Mouse drop/resize: put `id` at `cell` and reflow the rest. */
export function placeAt(
  items: Placement[],
  id: string,
  cell: Cell,
  columns: number,
): Placement[] {
  const item = items.find((p) => p.id === id);
  if (!item) return items;
  const target = clampCell(cell, columns);
  return arrange(items, {
    id,
    cell: target,
    tie: target.y > item.y ? "after" : "before",
  });
}

/** True when both lists place the same ids at the same cells. */
export function samePlacements(a: Placement[], b: Placement[]): boolean {
  if (a.length !== b.length) return false;
  const byId = new Map(b.map((p) => [p.id, p]));
  return a.every((p) => {
    const q = byId.get(p.id);
    return q && q.x === p.x && q.y === p.y && q.w === p.w && q.h === p.h;
  });
}
