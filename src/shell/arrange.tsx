import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Cell, Direction, Placement } from "./grid/engine";
import { moveStep, placeAt, resizeStep, samePlacements } from "./grid/engine";
import { sizeLimits } from "./layout/resolve";
import { useLayout } from "./layout/store";
import type { LayoutFile, Tab, WidgetInstance } from "./layout/types";
import type { GridGeometry } from "./Shell";

/**
 * The arrangement actions shared by the keyboard, the ◫ menu and the mouse
 * (plan 01: "both paths call the same moveWidget / resizeWidget actions").
 * Each one edits the current breakpoint only, and saves a layout for it.
 */
export type Arrange = {
  geometry: GridGeometry;
  moveWidget: (widgetId: string, direction: Direction) => void;
  resizeWidget: (widgetId: string, direction: Direction) => void;
  /** Mouse drop or corner resize: put the widget at `cell`. */
  placeWidget: (widgetId: string, cell: Cell) => void;
  /** Saves the given placements for the widget's tab (live drag preview). */
  setPlacements: (tabId: string, placements: Placement[]) => void;
};

const ArrangeContext = createContext<Arrange | null>(null);

export function findWidget(
  layout: LayoutFile,
  widgetId: string,
): { tab: Tab; widget: WidgetInstance } | undefined {
  for (const tab of layout.tabs) {
    const widget = tab.widgets.find((w) => w.id === widgetId);
    if (widget) return { tab, widget };
  }
  return undefined;
}

export function ArrangeProvider({
  geometry,
  children,
}: {
  geometry: GridGeometry;
  children: ReactNode;
}) {
  const { layout, dispatch } = useLayout();

  // Actions read the latest state, so dialogs opened earlier stay correct.
  const latest = useRef({ layout, geometry });
  latest.current = { layout, geometry };

  const actions = useMemo(() => {
    const update = (
      widgetId: string,
      change: (
        placements: Placement[],
        widget: WidgetInstance,
        geometry: GridGeometry,
      ) => Placement[],
    ) => {
      const { layout, geometry } = latest.current;
      const found = findWidget(layout, widgetId);
      if (!found) return;
      const placements = geometry.placements[found.tab.id] ?? [];
      const next = change(placements, found.widget, geometry);
      if (samePlacements(next, placements)) return;
      dispatch({
        type: "setPlacements",
        tabId: found.tab.id,
        columns: geometry.columns,
        placements: next,
      });
    };

    return {
      moveWidget: (widgetId: string, direction: Direction) =>
        update(widgetId, (placements, _, g) =>
          moveStep(placements, widgetId, direction, g.columns),
        ),
      resizeWidget: (widgetId: string, direction: Direction) =>
        update(widgetId, (placements, widget, g) =>
          resizeStep(
            placements,
            widgetId,
            direction,
            g.columns,
            sizeLimits(widget.type, g.columns, g.width),
          ),
        ),
      placeWidget: (widgetId: string, cell: Cell) =>
        update(widgetId, (placements, widget, g) => {
          const limits = sizeLimits(widget.type, g.columns, g.width);
          return placeAt(
            placements,
            widgetId,
            {
              ...cell,
              w: Math.max(limits.minW, cell.w),
              h: Math.max(limits.minH, cell.h),
            },
            g.columns,
          );
        }),
      setPlacements: (tabId: string, placements: Placement[]) =>
        dispatch({
          type: "setPlacements",
          tabId,
          columns: latest.current.geometry.columns,
          placements,
        }),
    };
  }, [dispatch]);

  const value = useMemo(() => ({ geometry, ...actions }), [geometry, actions]);
  return <ArrangeContext value={value}>{children}</ArrangeContext>;
}

export function useArrange(): Arrange {
  const ctx = useContext(ArrangeContext);
  if (!ctx)
    throw new Error("useArrange must be used within an ArrangeProvider");
  return ctx;
}

/**
 * Arrange mode (the tab bar's `Arrange` button, `Ctrl+L`): only while it is
 * on can widgets be dragged, resized, moved with Ctrl+arrows, given their
 * layout menu (`◫`) or removed (`×`). Outside it they cannot move by accident.
 */
export type ArrangeMode = {
  arranging: boolean;
  setArranging: (on: boolean) => void;
};

const ArrangeModeContext = createContext<ArrangeMode>({
  arranging: false,
  setArranging: () => {},
});

export function ArrangeModeProvider({ children }: { children: ReactNode }) {
  const [arranging, setArranging] = useState(false);
  const value = useMemo(() => ({ arranging, setArranging }), [arranging]);
  return <ArrangeModeContext value={value}>{children}</ArrangeModeContext>;
}

export function useArrangeMode(): ArrangeMode {
  return useContext(ArrangeModeContext);
}
