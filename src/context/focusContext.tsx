import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useKeyboard } from "@opentui/react";

type FocusContext = {
  /** The focused widget; undefined while a shell dialog is open. */
  activeWidgetId: string | undefined;
  setActiveWidget: (id: string) => void;
};

const FocusContext = createContext<FocusContext | null>(null);

/**
 * Tracks which widget of the visible tab is focused; each tab remembers its
 * own. Keyboard shortcuts of a widget only fire while it is focused.
 * Alt+N / Alt+P cycle through the tab's widgets in reading order.
 */
export function FocusProvider({
  tabId,
  order,
  suspended = false,
  children,
}: {
  tabId: string;
  /** Widget ids of the visible tab, in reading order. */
  order: string[];
  /** A shell dialog is open: no widget is focused and Alt+N/P do nothing. */
  suspended?: boolean;
  children: ReactNode;
}) {
  const [byTab, setByTab] = useState<Record<string, string>>({});

  const remembered = byTab[tabId];
  const active =
    remembered !== undefined && order.includes(remembered)
      ? remembered
      : order[0];

  const setActiveWidget = useCallback(
    (id: string) => setByTab((prev) => ({ ...prev, [tabId]: id })),
    [tabId],
  );

  useKeyboard((key) => {
    if (suspended || order.length === 0) return;
    if (!key.meta || key.ctrl || (key.name !== "n" && key.name !== "p")) {
      return;
    }

    const step = key.name === "n" ? 1 : -1;
    const current = active ? order.indexOf(active) : -1;
    const next = (current + step + order.length) % order.length;
    setActiveWidget(order[next]!);
  });

  const value = useMemo(
    () => ({
      activeWidgetId: suspended ? undefined : active,
      setActiveWidget,
    }),
    [active, suspended, setActiveWidget],
  );

  return <FocusContext value={value}>{children}</FocusContext>;
}

export function useFocus(): FocusContext {
  const ctx = useContext(FocusContext);
  if (!ctx) {
    throw new Error("useFocus must be used within a FocusProvider");
  }
  return ctx;
}

export function useIsActiveWidget(id: string): boolean {
  return useFocus().activeWidgetId === id;
}
