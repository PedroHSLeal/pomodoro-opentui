import { getWidget } from "../../widgets/registry";
import {
  COLUMN_COUNTS,
  minColumns,
  scaleColumns,
  type Columns,
} from "../grid/breakpoints";
import {
  arrange,
  firstFreeSpot,
  type Placement,
  type SizeLimits,
} from "../grid/engine";
import type { Tab, WidgetInstance } from "./types";

/** Sizes used for a widget whose type is not installed (its placeholder). */
const PLACEHOLDER = { minW: 20, minH: 3, defaultW: 4, defaultH: 6 };

export function widgetSizes(type: string) {
  const definition = getWidget(type);
  if (!definition) return PLACEHOLDER;
  const { minW, minH, defaultW, defaultH } = definition;
  return { minW, minH: Math.max(2, minH), defaultW, defaultH };
}

/** Minimum size of a widget in cells at this breakpoint and width. */
export function sizeLimits(
  type: string,
  columns: Columns,
  width: number,
): SizeLimits {
  const sizes = widgetSizes(type);
  return { minW: minColumns(sizes.minW, width, columns), minH: sizes.minH };
}

/** Default size (in cells of this breakpoint) of a new widget. */
export function defaultCell(type: string, columns: Columns) {
  const sizes = widgetSizes(type);
  return {
    w: scaleColumns(sizes.defaultW, 12, columns),
    h: Math.max(sizes.minH, sizes.defaultH),
  };
}

/**
 * The saved layout to start from for `columns`: its own, else the nearest
 * wider saved one, else the nearest narrower one.
 */
function sourceLayout(
  tab: Tab,
  columns: Columns,
): { columns: Columns; placements: Placement[] } | undefined {
  const own = tab.layouts[columns];
  if (own) return { columns, placements: own };

  const index = COLUMN_COUNTS.indexOf(columns);
  const wider = COLUMN_COUNTS.slice(0, index).reverse();
  const narrower = COLUMN_COUNTS.slice(index + 1);

  for (const candidate of [...wider, ...narrower]) {
    const placements = tab.layouts[candidate];
    if (placements) return { columns: candidate, placements };
  }
  return undefined;
}

/**
 * Placements of a tab's widgets at a breakpoint (plan 01, "Breakpoints").
 * Never shrinks a widget below its minimum, never leaves holes, and places
 * widgets missing from the saved layout in the first free spot.
 */
export function resolveLayout(
  tab: Tab,
  columns: Columns,
  width: number,
): Placement[] {
  const byId = new Map(tab.widgets.map((w) => [w.id, w]));
  const source = sourceLayout(tab, columns);

  let placements = (source?.placements ?? [])
    .filter((p) => byId.has(p.id))
    .map((p) =>
      source!.columns === columns
        ? p
        : {
            ...p,
            x: Math.round((p.x * columns) / source!.columns),
            w: scaleColumns(p.w, source!.columns, columns),
          },
    );

  placements = placements.map((p) =>
    fitToLimits(p, byId.get(p.id)!, columns, width),
  );

  // Reading order matters for the stacked (1 column) breakpoint.
  placements = arrange(placements);

  for (const widget of tab.widgets) {
    if (placements.some((p) => p.id === widget.id)) continue;
    const { w, h } = defaultCell(widget.type, columns);
    const limits = sizeLimits(widget.type, columns, width);
    const cell = firstFreeSpot(
      placements,
      Math.max(w, limits.minW),
      h,
      columns,
    );
    placements.push({ id: widget.id, ...cell });
  }

  return placements;
}

function fitToLimits(
  p: Placement,
  widget: WidgetInstance,
  columns: Columns,
  width: number,
): Placement {
  const limits = sizeLimits(widget.type, columns, width);
  const w = Math.min(columns, Math.max(limits.minW, p.w));
  return {
    id: p.id,
    x: Math.min(columns - w, Math.max(0, p.x)),
    y: p.y,
    w,
    h: Math.max(limits.minH, p.h),
  };
}
