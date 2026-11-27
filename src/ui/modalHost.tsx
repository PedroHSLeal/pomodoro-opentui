import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useKeyboard } from "@opentui/react";

type ModalHost = {
  /** Shows a dialog above the whole shell, replacing any open one. */
  show: (content: ReactNode) => void;
  close: () => void;
  isOpen: boolean;
};

const ModalHostContext = createContext<ModalHost | null>(null);

/**
 * Holds the one dialog shown above the whole shell (plan 01,
 * `useWidgetModal`). While it is open no widget is focused, so widget keys
 * and the shell's shortcuts are off; `Esc` closes it.
 */
export function ModalHostProvider({
  children,
}: {
  children: (host: ModalHost, dialog: ReactNode) => ReactNode;
}) {
  const [content, setContent] = useState<ReactNode | null>(null);

  const show = useCallback((next: ReactNode) => setContent(next), []);
  const close = useCallback(() => setContent(null), []);
  const isOpen = content !== null;

  useKeyboard((key) => {
    if (isOpen && key.name === "escape") close();
  });

  const host = useMemo(() => ({ show, close, isOpen }), [show, close, isOpen]);

  return (
    <ModalHostContext value={host}>{children(host, content)}</ModalHostContext>
  );
}

/** Opens dialogs above the whole shell (e.g. a widget's "New draft"). */
export function useShellModal(): ModalHost {
  const ctx = useContext(ModalHostContext);
  if (!ctx) {
    throw new Error("useShellModal must be used within a ModalHostProvider");
  }
  return ctx;
}
