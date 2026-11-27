import { useMemo } from "react";
import { useWidgetSize } from "../ui/WidgetContainer";

type Size = { w?: number; h?: number };

/**
 * Same contract as the old terminal-based breakpoints, but measured against
 * the current widget content area: a breakpoint is `true` when the widget is smaller than
 * the given width or height.
 */
export function useWidgetBreakpoints<T extends string>(
  sizes: Record<T, Size>,
): Record<T, boolean> {
  const { width, height } = useWidgetSize();

  return useMemo(() => {
    const out = {} as Record<T, boolean>;

    for (const bp of Object.keys(sizes) as T[]) {
      const fitsWidth = (sizes[bp].w ?? 0) <= width;
      const fitsHeight = (sizes[bp].h ?? 0) <= height;

      out[bp] = !(fitsWidth && fitsHeight);
    }

    return out;
  }, [sizes, width, height]);
}
