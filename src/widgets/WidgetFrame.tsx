import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RGBA, type BoxRenderable } from "@opentui/core";
import { useFocus } from "../context/focusContext";
import { PALETTE } from "../color";

export type WidgetSize = { width: number; height: number };

const WidgetSizeContext = createContext<WidgetSize | null>(null);

const ACTIVE_BORDER = RGBA.fromHex("#D6DB23");

export function borderColorFor(active: boolean) {
  return active ? ACTIVE_BORDER : PALETTE.GRAY;
}

type Props = {
  id: string;
  /**
   * Draw the rounded border (highlighted while the widget is active). Widgets
   * that draw their own bordered panels pass false and use `borderColorFor`.
   */
  framed: boolean;
  children: ReactNode;
};

/**
 * Border + focus handling shared by every widget. Measures its own box so the
 * widget inside can adapt to the space it was given (see useWidgetBreakpoints).
 */
export function WidgetFrame({ id, framed, children }: Props) {
  const { activeWidgetId, setActiveWidget } = useFocus();
  const ref = useRef<BoxRenderable>(null);
  const [size, setSize] = useState<WidgetSize>({ width: 0, height: 0 });

  const measure = (box: BoxRenderable) => {
    setSize((prev) =>
      prev.width === box.width && prev.height === box.height
        ? prev
        : { width: box.width, height: box.height },
    );
  };

  useLayoutEffect(() => {
    if (ref.current) measure(ref.current);
  }, []);

  return (
    <box
      ref={ref}
      {...(framed && {
        borderStyle: "rounded",
        borderColor: borderColorFor(activeWidgetId === id),
        paddingX: 1,
      })}
      flexGrow={1}
      flexShrink={1}
      overflow="hidden"
      onSizeChange={function (this: BoxRenderable) {
        measure(this);
      }}
      onMouseDown={() => setActiveWidget(id)}
    >
      <WidgetSizeContext value={size}>{children}</WidgetSizeContext>
    </box>
  );
}

/** Outer size (border included) of the widget currently being rendered. */
export function useWidgetSize(): WidgetSize {
  const ctx = useContext(WidgetSizeContext);
  if (!ctx) {
    throw new Error("useWidgetSize must be used within a WidgetFrame");
  }
  return ctx;
}
