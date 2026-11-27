import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useKeyboard } from "@opentui/react";
import type { MouseEvent } from "@opentui/core";
import type { Placement } from "../grid/engine";

/** A mouse drag (move by the topbar) or resize (by the corner) in progress. */
export type DragState = {
  kind: "move" | "resize";
  widgetId: string;
  tabId: string;
  /** Placements of the whole tab if the widget were dropped now. */
  preview: Placement[];
  /** While moving: the tab label under the pointer (drop moves it there). */
  dropTab: string | null;
};

/** Whoever got the mouse-down (a topbar or a resize corner). */
export type PointerOwner = {
  move: (event: MouseEvent) => void;
  end: () => void;
};

type DragContext = {
  /** Set on mouse-down; receives every drag and the release. */
  ownerRef: RefObject<PointerOwner | null>;
  drag: DragState | null;
  /** The current drag, readable from event handlers without re-rendering. */
  dragRef: RefObject<DragState | null>;
  setDrag: (next: DragState | null) => void;
  setDropTab: (tabId: string | null) => void;
};

const Context = createContext<DragContext | null>(null);

/**
 * Mouse handlers for the shell's root box. OpenTUI sends a drag to the
 * renderable under the pointer when the drag starts, which is rarely the
 * 1-row topbar that was pressed (dragging down leaves it at once), so drags
 * and releases are caught at the root and passed to the owner.
 */
export function useRootPointerHandlers() {
  const { ownerRef } = useDrag();
  return useMemo(
    () => ({
      onMouseDrag: (event: MouseEvent) => ownerRef.current?.move(event),
      onMouseDragEnd: () => {
        const owner = ownerRef.current;
        ownerRef.current = null;
        owner?.end();
      },
      onMouseUp: () => {
        const owner = ownerRef.current;
        ownerRef.current = null;
        owner?.end();
      },
    }),
    [ownerRef],
  );
}

/**
 * Holds the drag in progress, shared by the grid (preview, ghost outline)
 * and the tab bar (drop on a tab label). `Esc` cancels it.
 */
export function DragProvider({ children }: { children: ReactNode }) {
  const [drag, setDragState] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const ownerRef = useRef<PointerOwner | null>(null);

  const setDrag = useCallback((next: DragState | null) => {
    dragRef.current = next;
    setDragState(next);
  }, []);

  const setDropTab = useCallback(
    (tabId: string | null) => {
      const current = dragRef.current;
      if (current?.kind !== "move" || current.dropTab === tabId) return;
      setDrag({ ...current, dropTab: tabId });
    },
    [setDrag],
  );

  useKeyboard((key) => {
    if (key.name === "escape" && dragRef.current) {
      key.preventDefault();
      ownerRef.current = null;
      setDrag(null);
    }
  });

  const value = useMemo(
    () => ({ drag, dragRef, ownerRef, setDrag, setDropTab }),
    [drag, setDrag, setDropTab],
  );
  return <Context value={value}>{children}</Context>;
}

export function useDrag(): DragContext {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useDrag must be used within a DragProvider");
  return ctx;
}
