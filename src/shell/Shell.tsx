import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  BoxRenderable,
  KeyEvent,
  ScrollBoxRenderable,
} from "@opentui/core";
import { useKeyboard } from "@opentui/react";
import { FocusProvider } from "../context/focusContext";
import { ModalHostProvider, useShellModal } from "../ui/modalHost";
import { TOKENS } from "../ui/tokens";
import type { RawSettings } from "../widgets/types";
import { columnsFor, type Columns } from "./grid/breakpoints";
import { readingOrder, type Placement } from "./grid/engine";
import { resolveLayout } from "./layout/resolve";
import { newTab, useLayout } from "./layout/store";
import type { LayoutFile, Tab } from "./layout/types";
import { RenameTabDialog } from "./dialogs/RenameTabDialog";
import { WidgetMenuDialog } from "./dialogs/WidgetMenuDialog";
import { ArrangeProvider, useArrange } from "./arrange";
import { useFocus } from "../context/focusContext";
import type { Direction } from "./grid/engine";
import type { WidgetAction } from "../ui/WidgetContainer";
import {
  DragProvider,
  useDrag,
  useRootPointerHandlers,
} from "./dnd/DragContext";
import { GhostOutline } from "./dnd/GhostOutline";
import { useGridDrag } from "./dnd/useGridDrag";
import { useShellCommands } from "./commands";
import { TabBar } from "./TabBar";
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
 * weeggi's shell: the tab bar above the active tab's dashboard grid. All
 * tabs stay mounted, so hidden timers keep running.
 */
export function Shell() {
  return (
    <ModalHostProvider>
      {(host, dialog) => <ShellFrame suspended={host.isOpen} dialog={dialog} />}
    </ModalHostProvider>
  );
}

function ShellFrame({
  suspended,
  dialog,
}: {
  suspended: boolean;
  dialog: ReactNode;
}) {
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
    <FocusProvider tabId={activeTab.id} order={order} suspended={suspended}>
      <ArrangeProvider geometry={geometry}>
        <DragProvider>
          <ArrangeKeys suspended={suspended} />
          <PointerRoot>
            <ShellTabBar activeTab={activeTab} suspended={suspended} />
            <box
              flexDirection="column"
              flexGrow={1}
              flexShrink={1}
              marginTop={1}
              marginLeft={1}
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
                    suspended={suspended}
                    geometry={geometry}
                  />
                ))}
            </box>
            {dialog}
          </PointerRoot>
        </DragProvider>
      </ArrangeProvider>
    </FocusProvider>
  );
}

/** The shell's root box; catches drags for the widget that was pressed. */
function PointerRoot({ children }: { children: ReactNode }) {
  const handlers = useRootPointerHandlers();
  return (
    <box
      flexDirection="column"
      flexGrow={1}
      backgroundColor={TOKENS.shell.background}
      {...handlers}
    >
      {children}
    </box>
  );
}

const ARROWS: Record<string, Direction> = {
  up: "up",
  down: "down",
  left: "left",
  right: "right",
};

/** Ctrl+arrows move the focused widget, Ctrl+Shift+arrows resize it. */
function ArrangeKeys({ suspended }: { suspended: boolean }) {
  const { activeWidgetId } = useFocus();
  const { moveWidget, resizeWidget } = useArrange();

  useKeyboard((key) => {
    const direction = ARROWS[key.name];
    if (suspended || !activeWidgetId || !direction || !key.ctrl || key.meta) {
      return;
    }
    // Keep the arrow from reaching a focused editor.
    key.preventDefault();
    if (key.shift) resizeWidget(activeWidgetId, direction);
    else moveWidget(activeWidgetId, direction);
  });

  return null;
}

/** Alt+1..9 / Alt+[ / Alt+] (also Ctrl+PgUp / Ctrl+PgDn), Ctrl+T, Ctrl+N. */
function tabKey(
  key: KeyEvent,
): "prev" | "next" | "new" | "widget" | number | null {
  if (key.ctrl && !key.meta && key.name === "t") return "new";
  if (key.ctrl && !key.meta && !key.shift && key.name === "n") return "widget";
  if (key.ctrl && key.name === "pageup") return "prev";
  if (key.ctrl && key.name === "pagedown") return "next";
  if (!key.meta || key.ctrl) return null;
  if (key.name === "[") return "prev";
  if (key.name === "]") return "next";
  if (/^[1-9]$/.test(key.name)) return Number(key.name) - 1;
  return null;
}

function ShellTabBar({
  activeTab,
  suspended,
}: {
  activeTab: Tab;
  suspended: boolean;
}) {
  const { layout, dispatch } = useLayout();
  const modal = useShellModal();
  const { drag, setDropTab } = useDrag();
  const commands = useShellCommands();

  const select = useCallback(
    (tabId: string) => dispatch({ type: "setActiveTab", tabId }),
    [dispatch],
  );

  const add = useCallback(
    () => dispatch({ type: "addTab", tab: newTab(layout) }),
    [dispatch, layout],
  );

  const rename = useCallback(
    (tabId: string) => {
      const tab = layout.tabs.find((t) => t.id === tabId);
      if (!tab) return;
      modal.show(
        <RenameTabDialog
          name={tab.name}
          onCancel={modal.close}
          onSubmit={(name) => {
            dispatch({ type: "renameTab", tabId, name });
            modal.close();
          }}
        />,
      );
    },
    [layout.tabs, dispatch, modal],
  );

  useKeyboard((key) => {
    if (suspended) return;
    const action = tabKey(key);
    if (action === null) return;
    key.preventDefault();

    const index = layout.tabs.findIndex((t) => t.id === activeTab.id);
    const count = layout.tabs.length;
    if (action === "new") add();
    else if (action === "widget") commands.openPicker();
    else if (action === "prev") {
      select(layout.tabs[(index - 1 + count) % count]!.id);
    } else if (action === "next") select(layout.tabs[(index + 1) % count]!.id);
    else if (layout.tabs[action]) select(layout.tabs[action].id);
  });

  return (
    <TabBar
      tabs={layout.tabs}
      activeTab={activeTab.id}
      onSelect={select}
      onRename={rename}
      onAdd={add}
      onAddWidget={commands.openPicker}
      onClose={layout.tabs.length > 1 ? commands.closeTab : undefined}
      dropTarget={drag?.kind === "move" ? drag.dropTab : null}
      onHoverTab={setDropTab}
    />
  );
}

function TabView({
  tab,
  visible,
  suspended,
  geometry,
}: {
  tab: Tab;
  visible: boolean;
  suspended: boolean;
  geometry: GridGeometry;
}) {
  const { dispatch } = useLayout();
  const modal = useShellModal();
  const { drag } = useDrag();
  const commands = useShellCommands();
  const contentRef = useRef<BoxRenderable | null>(null);
  const scrollRef = useRef<ScrollBoxRenderable | null>(null);
  const dragHandlers = useGridDrag({ tab, geometry, contentRef, scrollRef });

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

  // Stable per widget, so the memoized slots do not re-render.
  const shellActions = useMemo(() => {
    const actions = new Map<string, WidgetAction[]>();
    for (const w of tab.widgets) {
      actions.set(w.id, [
        {
          // Single-width, so it sits centred like the other icons (⚙ is
          // drawn two cells wide in many terminals).
          icon: "≡",
          label: "menu",
          onPress: () =>
            modal.show(
              <WidgetMenuDialog
                widgetId={w.id}
                onRemove={commands.removeWidget}
              />,
            ),
        },
        {
          icon: "×",
          label: "remove",
          onPress: () => commands.removeWidget(w.id),
        },
      ]);
    }
    return actions;
  }, [tab.widgets, modal, commands]);

  // While a widget of this tab is dragged, draw the preview (live reflow).
  const dragging = drag?.tabId === tab.id ? drag : null;
  const shown = useMemo(
    () =>
      dragging
        ? displayPlacements(tab, dragging.preview)
        : (geometry.display[tab.id] ?? []),
    [dragging, tab, geometry],
  );
  const target =
    dragging && !dragging.dropTab
      ? shown.find((p) => p.id === dragging.widgetId)
      : undefined;

  return (
    <TabGrid
      tab={tab}
      visible={visible}
      placements={shown}
      suspended={suspended}
      emptyHint="This tab is empty. Press Ctrl+N or click + Widget to add one."
      scrollRef={scrollRef}
      contentRef={contentRef}
      overlay={
        target && (
          <GhostOutline
            frame={frameOf(target, geometry.columns, geometry.width)}
          />
        )
      }
      renderWidget={(widgetId, placement) => {
        const handlers = dragHandlers(widgetId);
        return (
          <WidgetSlot
            key={widgetId}
            instance={byId.get(widgetId)!}
            frame={frameOf(placement, geometry.columns, geometry.width)}
            onCollapsedChange={onCollapsedChange}
            onSettingsChange={onSettingsChange}
            shellActions={shellActions.get(widgetId)}
            dragging={dragging?.widgetId === widgetId}
            topbarHandlers={handlers.topbar}
            resizeHandlers={handlers.resize}
          />
        );
      }}
    />
  );
}
