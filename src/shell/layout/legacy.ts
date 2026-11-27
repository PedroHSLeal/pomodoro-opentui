import { CliError } from "../../models/error";
import { getWidget } from "../../widgets/registry";
import { LAYOUT_VERSION } from "./types";

/**
 * Conversion of the split-tree layout used before the grid (phases 0–2):
 *
 *   { split: "column", children: [{ widget: "timer", size: 11 }, ...] }
 *
 * Column splits stack their children, row splits share the 12 columns.
 * Widget ids are kept, including the position-based ids the old format
 * generated ("0.1"), because drafts widgets store their files under them.
 */

type RawObject = Record<string, unknown>;

const COLUMNS = 12;
const FALLBACK_HEIGHT = 12;

export function isSplitTree(raw: unknown): raw is RawObject {
  return (
    isObject(raw) &&
    raw.version === undefined &&
    ("split" in raw || "widget" in raw)
  );
}

type Out = {
  widgets: RawObject[];
  placements: { id: string; x: number; y: number; w: number; h: number }[];
};

export function convertSplitTree(root: RawObject): RawObject {
  const out: Out = { widgets: [], placements: [] };
  convert(root, "0", 0, COLUMNS, 0, "column", out);

  return {
    version: LAYOUT_VERSION,
    tabs: [
      {
        id: "t_main",
        name: "Main",
        widgets: out.widgets,
        layouts: { [COLUMNS]: out.placements },
      },
    ],
  };
}

/** Places `node` at column `x`, `w` wide, from row `y`; returns its height. */
function convert(
  node: unknown,
  autoId: string,
  x: number,
  w: number,
  y: number,
  parent: "row" | "column",
  out: Out,
): number {
  if (!isObject(node)) {
    throw new CliError("old layout: every node must be an object");
  }
  const id = typeof node.id === "string" ? node.id : autoId;

  if ("widget" in node) {
    const type = String(node.widget);
    const size =
      parent === "column" && typeof node.size === "number"
        ? node.size
        : undefined;
    // The old size was the height without the gap below the widget.
    const h =
      size !== undefined
        ? size + 1
        : (getWidget(type)?.defaultH ?? FALLBACK_HEIGHT);

    out.widgets.push({
      id,
      type,
      settings: isObject(node.props) ? node.props : {},
    });
    out.placements.push({ id, x, y, w, h });
    return h;
  }

  const children = Array.isArray(node.children) ? node.children : [];

  if (node.split === "row") {
    const widths = shareColumns(children.length, w);
    let cx = x;
    let height = 0;
    children.forEach((child, i) => {
      const cw = widths[i]!;
      // Overlaps (more children than columns) are pushed down on load.
      const at = Math.min(cx, x + w - cw);
      height = Math.max(
        height,
        convert(child, `${autoId}.${i}`, at, cw, y, "row", out),
      );
      cx += cw;
    });
    return height;
  }

  let cy = y;
  children.forEach((child, i) => {
    cy += convert(child, `${autoId}.${i}`, x, w, cy, "column", out);
  });
  return cy - y;
}

/** Splits `w` columns into `n` near-equal parts (at least 1 each). */
function shareColumns(n: number, w: number): number[] {
  if (n === 0) return [];
  if (n > w) {
    // More children than columns: 1 column each, the extra ones overlap.
    return Array.from({ length: n }, () => 1);
  }
  const base = Math.floor(w / n);
  return Array.from({ length: n }, (_, i) => base + (i < w % n ? 1 : 0));
}

function isObject(value: unknown): value is RawObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
