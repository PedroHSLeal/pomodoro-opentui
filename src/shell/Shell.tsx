import { useCallback, useMemo, useState } from "react";
import type { BoxRenderable } from "@opentui/core";
import { FocusProvider } from "../context/focusContext";
import { TOKENS } from "../ui/tokens";
import type { RawSettings } from "../widgets/types";
import { columnsFor, type Columns } from "./grid/breakpoints";
import { readingOrder, type Placement } from "./grid/engine";
import { resolveLayout } from "./layout/resolve";
import { useLayout } from "./layout/store";
import type { LayoutFile, Tab } from "./layout/types";
import { displayPlacements, frameOf, TabGrid } from "./TabGrid";
import { WidgetSlot } from "./WidgetSlot";

/** The vertical scrollbar of a tab's grid takes one column. */
const SCROLLBAR_WIDTH = 1;

export type GridGeometry = {
  /** Width of the grid in cells. */
  width: number;
  columns: Columns;
  /** Per tab: placements at this breakpoint (saved or derived). */
  placements: Record<string, Placement[]>;
  /** Per tab: where widgets are drawn (collapsed ones shrunk). */
  display: Record<string, Placement[]>;
};

export function useGridGeometry(
  layout: LayoutFile,
  areaWidth: number,
): GridGeometry {
  const width = Math.max(1, areaWidth - SCROLLBAR_WIDTH);
  const columns = columnsFor(width);

  return useMemo(() => {
    const placements: Record<string, Placement[]> = {};
    const display: Record<string, Placement[]> = {};
    for (const tab of layout.tabs) {
      const resolved = resolveLayout(tab, columns, width);
      placements[tab.id] = resolved;
      display[tab.id] = displayPlacements(tab, resolved);
    }
    return { width, columns, placements, display };
  }, [layout.tabs, columns, width]);
}

/**
 * weeggi's shell: the active tab's dashboard grid (all tabs stay mounted).
 */
export function Shell() {
  const { layout } = useLayout();
  const [areaWidth, setAreaWidth] = useState(0);
  const geometry = useGridGeometry(layout, areaWidth);

  const activeTab =
    layout.tabs.find((t) => t.id === layout.activeTab) ?? layout.tabs[0]!;
  const order = useMemo(
    () => readingOrder(geometry.display[activeTab.id] ?? []),
    [geometry, activeTab.id],
  );

  return (
    <FocusProvider tabId={activeTab.id} order={order}>
      <box
        flexDirection="column"
        flexGrow={1}
        paddingTop={1}
        paddingLeft={1}
        backgroundColor={TOKENS.shell.background}
      >
        <box
          flexDirection="column"
          flexGrow={1}
          flexShrink={1}
          onSizeChange={function (this: BoxRenderable) {
            setAreaWidth(this.width);
          }}
        >
          {areaWidth > 0 &&
            layout.tabs.map((tab) => (
              <TabView
                key={tab.id}
                tab={tab}
                visible={tab.id === activeTab.id}
                geometry={geometry}
              />
            ))}
        </box>
      </box>
    </FocusProvider>
  );
}

function TabView({
  tab,
  visible,
  geometry,
}: {
  tab: Tab;
  visible: boolean;
  geometry: GridGeometry;
}) {
  const { dispatch } = useLayout();

  const onCollapsedChange = useCallback(
    (widgetId: string, collapsed: boolean) =>
      dispatch({ type: "setCollapsed", widgetId, collapsed }),
    [dispatch],
  );
  const onSettingsChange = useCallback(
    (widgetId: string, settings: RawSettings) =>
      dispatch({ type: "updateSettings", widgetId, settings }),
    [dispatch],
  );

  const byId = useMemo(
    () => new Map(tab.widgets.map((w) => [w.id, w])),
    [tab.widgets],
  );

  return (
    <TabGrid
      tab={tab}
      visible={visible}
      placements={geometry.display[tab.id] ?? []}
      suspended={false}
      renderWidget={(widgetId, placement) => (
        <WidgetSlot
          key={widgetId}
          instance={byId.get(widgetId)!}
          frame={frameOf(placement, geometry.columns, geometry.width)}
          onCollapsedChange={onCollapsedChange}
          onSettingsChange={onSettingsChange}
        />
      )}
    />
  );
}
