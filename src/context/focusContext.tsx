import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useKeyboard } from "@opentui/react";

type FocusContext = {
  activeWidgetId: string | undefined;
  setActiveWidget: (id: string) => void;
};

const FocusContext = createContext<FocusContext | null>(null);

/**
 * Tracks which widget is active. Keyboard shortcuts of a widget only fire
 * while it is active. Alt+N / Alt+P cycle through widgets in layout order.
 */
export function FocusProvider({
  widgetIds,
  children,
}: {
  widgetIds: string[];
  children: ReactNode;
}) {
  const [activeWidgetId, setActiveWidget] = useState(widgetIds[0]);

  useKeyboard((key) => {
    if (!key.meta || (key.name !== "n" && key.name !== "p")) return;

    const step = key.name === "n" ? 1 : -1;
    setActiveWidget((active) => {
      const current = active ? widgetIds.indexOf(active) : -1;
      const next = (current + step + widgetIds.length) % widgetIds.length;
      return widgetIds[next];
    });
  });

  const value = useMemo(
    () => ({ activeWidgetId, setActiveWidget }),
    [activeWidgetId],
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
