import { SPACING } from "../../ui/tokens";

/** Column counts, widest first (plan 01, "Breakpoints"). */
export const COLUMN_COUNTS = [12, 8, 6, 4, 1] as const;
export type Columns = (typeof COLUMN_COUNTS)[number];

const BREAKPOINTS: { minWidth: number; columns: Columns }[] = [
  { minWidth: 160, columns: 12 },
  { minWidth: 120, columns: 8 },
  { minWidth: 80, columns: 6 },
  { minWidth: 50, columns: 4 },
];

/** Number of grid columns for a grid area `width` cells wide. */
export function columnsFor(width: number): Columns {
  return BREAKPOINTS.find((bp) => width >= bp.minWidth)?.columns ?? 1;
}

export function isColumns(value: number): value is Columns {
  return (COLUMN_COUNTS as readonly number[]).includes(value);
}

/** Width of one column in cells; the remainder goes to the last column. */
export function columnWidth(width: number, columns: Columns): number {
  return Math.max(1, Math.floor(width / columns));
}

/**
 * A widget's minimum width (terminal characters) in columns: enough columns
 * to hold `minW` cells plus the gap to its neighbour.
 */
export function minColumns(
  minW: number,
  width: number,
  columns: Columns,
): number {
  const needed = Math.ceil((minW + SPACING.gap) / columnWidth(width, columns));
  return Math.min(columns, Math.max(1, needed));
}

/** Scales a width given in `from` columns to `to` columns, at least 1. */
export function scaleColumns(w: number, from: number, to: Columns): number {
  return Math.min(to, Math.max(1, Math.round((w * to) / from)));
}
