import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import type { RawSettings } from "../../widgets/types";
import { COLUMN_COUNTS, type Columns } from "../grid/breakpoints";
import {
  compact,
  firstFreeSpot,
  gridHeight,
  type Placement,
} from "../grid/engine";
import { randomId } from "./ids";
import { saveLayout } from "./layoutService";
import { defaultCell } from "./resolve";
import type { LayoutFile, Tab, WidgetInstance } from "./types";

export type LayoutAction =
  | {
      type: "setPlacements";
      tabId: string;
      columns: Columns;
      placements: Placement[];
    }
  | { type: "setCollapsed"; widgetId: string; collapsed: boolean }
  | { type: "updateSettings"; widgetId: string; settings: RawSettings }
  | { type: "setActiveTab"; tabId: string }
  | { type: "addTab"; tab: Tab }
  | { type: "renameTab"; tabId: string; name: string }
  | { type: "removeTab"; tabId: string }
  | { type: "addWidget"; tabId: string; widget: WidgetInstance }
  | { type: "removeWidget"; widgetId: string }
  | { type: "moveWidgetToTab"; widgetId: string; tabId: string };

function mapTab(
  state: LayoutFile,
  tabId: string,
  fn: (tab: Tab) => Tab,
): LayoutFile {
  return {
    ...state,
    tabs: state.tabs.map((t) => (t.id === tabId ? fn(t) : t)),
  };
}

function mapWidget(
  state: LayoutFile,
  widgetId: string,
  fn: (w: WidgetInstance) => WidgetInstance,
): LayoutFile {
  return {
    ...state,
    tabs: state.tabs.map((tab) =>
      tab.widgets.some((w) => w.id === widgetId)
        ? {
            ...tab,
            widgets: tab.widgets.map((w) => (w.id === widgetId ? fn(w) : w)),
          }
        : tab,
    ),
  };
}

/** Applies `fn` to every saved breakpoint layout of a tab. */
function mapLayouts(
  tab: Tab,
  fn: (placements: Placement[], columns: Columns) => Placement[],
): Tab {
  const layouts: Tab["layouts"] = {};
  for (const columns of COLUMN_COUNTS) {
    const placements = tab.layouts[columns];
    if (placements) layouts[columns] = fn(placements, columns);
  }
  return { ...tab, layouts };
}

function withoutWidget(tab: Tab, widgetId: string): Tab {
  return mapLayouts(
    { ...tab, widgets: tab.widgets.filter((w) => w.id !== widgetId) },
    (placements) => compact(placements.filter((p) => p.id !== widgetId)),
  );
}

/**
 * Adds a widget to every saved breakpoint layout of a tab (plan 01: adding
 * and moving to another tab apply to all breakpoints). A tab with no saved
 * layout yet gets a 12-column one, so the position is stable.
 */
function withWidget(
  tab: Tab,
  widget: WidgetInstance,
  where: "firstFree" | "bottom",
): Tab {
  const base =
    Object.keys(tab.layouts).length > 0 ? tab : { ...tab, layouts: { 12: [] } };
  return mapLayouts(
    { ...base, widgets: [...base.widgets, widget] },
    (placements, columns) => {
      const { w, h } = defaultCell(widget.type, columns);
      const cell =
        where === "bottom"
          ? { x: 0, y: gridHeight(placements), w, h }
          : firstFreeSpot(placements, w, h, columns);
      return [...placements, { id: widget.id, ...cell }];
    },
  );
}

export function layoutReducer(
  state: LayoutFile,
  action: LayoutAction,
): LayoutFile {
  switch (action.type) {
    case "setPlacements":
      return mapTab(state, action.tabId, (tab) => ({
        ...tab,
        layouts: { ...tab.layouts, [action.columns]: action.placements },
      }));

    case "setCollapsed":
      return mapWidget(state, action.widgetId, ({ collapsed: _, ...w }) =>
        action.collapsed ? { ...w, collapsed: true } : w,
      );

    case "updateSettings":
      return mapWidget(state, action.widgetId, (w) => ({
        ...w,
        settings: action.settings,
      }));

    case "setActiveTab":
      return state.tabs.some((t) => t.id === action.tabId)
        ? { ...state, activeTab: action.tabId }
        : state;

    case "addTab":
      return {
        ...state,
        tabs: [...state.tabs, action.tab],
        activeTab: action.tab.id,
      };

    case "renameTab":
      return mapTab(state, action.tabId, (tab) => ({
        ...tab,
        name: action.name,
      }));

    case "removeTab": {
      if (state.tabs.length <= 1) return state;
      const index = state.tabs.findIndex((t) => t.id === action.tabId);
      if (index < 0) return state;
      const tabs = state.tabs.filter((t) => t.id !== action.tabId);
      const activeTab =
        state.activeTab === action.tabId
          ? tabs[Math.min(index, tabs.length - 1)]!.id
          : state.activeTab;
      return { ...state, tabs, activeTab };
    }

    case "addWidget":
      return mapTab(state, action.tabId, (tab) =>
        withWidget(tab, action.widget, "firstFree"),
      );

    case "removeWidget":
      return {
        ...state,
        tabs: state.tabs.map((tab) =>
          tab.widgets.some((w) => w.id === action.widgetId)
            ? withoutWidget(tab, action.widgetId)
            : tab,
        ),
      };

    case "moveWidgetToTab": {
      const from = state.tabs.find((t) =>
        t.widgets.some((w) => w.id === action.widgetId),
      );
      if (!from || from.id === action.tabId) return state;
      const widget = from.widgets.find((w) => w.id === action.widgetId)!;
      return {
        ...state,
        tabs: state.tabs.map((tab) =>
          tab.id === from.id
            ? withoutWidget(tab, widget.id)
            : tab.id === action.tabId
              ? withWidget(tab, widget, "bottom")
              : tab,
        ),
      };
    }
  }
}

/** Every widget and tab id in use. */
export function takenIds(layout: LayoutFile): Set<string> {
  const ids = new Set<string>();
  for (const tab of layout.tabs) {
    ids.add(tab.id);
    for (const w of tab.widgets) ids.add(w.id);
  }
  return ids;
}

export function newWidgetId(layout: LayoutFile): string {
  return randomId("w", takenIds(layout));
}

export function newTab(layout: LayoutFile, name?: string): Tab {
  const id = randomId("t", takenIds(layout));
  let n = layout.tabs.length + 1;
  while (layout.tabs.some((t) => t.name === `Tab ${n}`)) n++;
  return { id, name: name ?? `Tab ${n}`, widgets: [], layouts: {} };
}

type Store = {
  layout: LayoutFile;
  dispatch: (action: LayoutAction) => void;
};

const LayoutContext = createContext<Store | null>(null);

/** Debounce for layout.json writes. */
const SAVE_DELAY_MS = 300;

let flushPending: (() => Promise<void>) | null = null;

/** Writes a pending layout change now (called on exit). */
export async function flushLayout(): Promise<void> {
  await flushPending?.();
}

/**
 * Holds the layout and saves it to `savePath` (debounced) after every
 * change. `saveNow` writes the initial layout right away (new file,
 * generated ids, converted format).
 */
export function LayoutProvider({
  initial,
  savePath,
  saveNow = false,
  children,
}: {
  initial: LayoutFile;
  savePath: string | null;
  saveNow?: boolean;
  children: ReactNode;
}) {
  const [layout, dispatch] = useReducer(layoutReducer, initial);
  const first = useRef(true);

  useEffect(() => {
    if (!savePath) return;
    if (first.current) {
      first.current = false;
      if (!saveNow) return;
    }

    let pending = true;
    const write = async () => {
      if (!pending) return;
      pending = false;
      await saveLayout(savePath, layout).catch(() => {
        // A failed write must not crash the UI; the next change retries.
      });
    };
    const timer = setTimeout(write, SAVE_DELAY_MS);
    flushPending = write;

    return () => clearTimeout(timer);
  }, [layout, savePath]);

  const value = useMemo(() => ({ layout, dispatch }), [layout]);
  return <LayoutContext value={value}>{children}</LayoutContext>;
}

export function useLayout(): Store {
  const ctx = useContext(LayoutContext);
  if (!ctx) throw new Error("useLayout must be used within a LayoutProvider");
  return ctx;
}
