import { useMemo, useRef } from "react";
import { useFocus } from "../context/focusContext";
import { moveToTrash } from "../services/trash";
import { useShellModal } from "../ui/modalHost";
import { getWidget } from "../widgets/registry";
import type { WidgetDefinition } from "../widgets/types";
import { findWidget } from "./arrange";
import { AddWidgetDialog } from "./dialogs/AddWidgetDialog";
import { ConfirmDialog } from "./dialogs/ConfirmDialog";
import { newWidgetId, useLayout } from "./layout/store";
import type { LayoutFile, Tab, WidgetInstance } from "./layout/types";

/**
 * A removed widget is unmounted first; its data moves to the trash a moment
 * later, after any debounced save it still had pending.
 */
const TRASH_DELAY_MS = 300;

function widgetLabel(widget: WidgetInstance): string {
  const title = getWidget(widget.type)?.title ?? widget.type;
  const name = widget.settings.title;
  return typeof name === "string" && name !== title
    ? `${title} "${name}"`
    : title;
}

function trashLater(widgets: WidgetInstance[], tab: Tab) {
  setTimeout(() => {
    for (const w of widgets) {
      moveToTrash({
        id: w.id,
        type: w.type,
        settings: w.settings,
        tab: tab.name,
      }).catch((error) =>
        console.error(`weeggi: could not move ${w.id} to the trash:`, error),
      );
    }
  }, TRASH_DELAY_MS);
}

/** Add / remove widgets and close tabs (plan 01, phase 7). */
export function useShellCommands() {
  const { layout, dispatch } = useLayout();
  const modal = useShellModal();
  const { setActiveWidget } = useFocus();

  const latest = useRef<LayoutFile>(layout);
  latest.current = layout;

  return useMemo(() => {
    const addWidget = (tabId: string, definition: WidgetDefinition) => {
      const id = newWidgetId(latest.current);
      dispatch({
        type: "addWidget",
        tabId,
        widget: {
          id,
          type: definition.type,
          settings: structuredClone(definition.defaultSettings ?? {}),
        },
      });
      setActiveWidget(id);
    };

    const openPicker = () => {
      const current = latest.current;
      const tab =
        current.tabs.find((t) => t.id === current.activeTab) ??
        current.tabs[0]!;
      modal.show(
        <AddWidgetDialog
          layout={current}
          tabName={tab.name}
          onCancel={modal.close}
          onAdd={(definition) => {
            modal.close();
            addWidget(tab.id, definition);
          }}
        />,
      );
    };

    const removeWidget = (widgetId: string) => {
      const found = findWidget(latest.current, widgetId);
      if (!found) return;
      const { tab, widget } = found;
      modal.show(
        <ConfirmDialog
          title="Remove widget"
          lines={[
            `Remove ${widgetLabel(widget)} from ${tab.name}?`,
            `Its data moves to ~/.config/weeggi/trash/${widget.id}/.`,
          ]}
          confirmLabel="Remove"
          onCancel={modal.close}
          onConfirm={() => {
            modal.close();
            dispatch({ type: "removeWidget", widgetId });
            trashLater([widget], tab);
          }}
        />,
      );
    };

    const closeTab = (tabId: string) => {
      const current = latest.current;
      const tab = current.tabs.find((t) => t.id === tabId);
      if (!tab || current.tabs.length <= 1) return;
      const names = tab.widgets.map(widgetLabel);
      modal.show(
        <ConfirmDialog
          title="Close tab"
          lines={[
            `Close ${tab.name}?`,
            names.length === 0
              ? "It has no widgets."
              : `Its widgets move to the trash: ${names.join(", ")}.`,
          ]}
          confirmLabel="Close tab"
          onCancel={modal.close}
          onConfirm={() => {
            modal.close();
            dispatch({ type: "removeTab", tabId });
            trashLater(tab.widgets, tab);
          }}
        />,
      );
    };

    return { addWidget, openPicker, removeWidget, closeTab };
  }, [dispatch, modal, setActiveWidget]);
}
