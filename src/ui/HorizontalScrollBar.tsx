import { useRef, useState } from "react";
import type { BoxRenderable, ColorInput, MouseEvent } from "@opentui/core";
import { TOKENS } from "./tokens";

/**
 * A terminal cell is about twice as tall as it is wide, so a full-row bar
 * looks twice as thick as a one-column vertical bar. Track and thumb are
 * drawn with lower half blocks to match it.
 */
const HALF = "▄";

export type HorizontalScrollBarProps = {
  /** Total width of the content, in columns. */
  scrollSize: number;
  /** Visible width, in columns. */
  viewportSize: number;
  /** First visible column. */
  position: number;
  onScroll: (position: number) => void;
  trackColor?: ColorInput;
  thumbColor?: ColorInput;
};

/**
 * One-row horizontal scrollbar with a half-height thumb. Drag the thumb, or
 * click the track to jump there.
 */
export function HorizontalScrollBar({
  scrollSize,
  viewportSize,
  position,
  onScroll,
  trackColor = TOKENS.scrollbar.track,
  thumbColor = TOKENS.scrollbar.thumb,
}: HorizontalScrollBarProps) {
  const ref = useRef<BoxRenderable>(null);
  const [width, setWidth] = useState(0);
  /** Where in the thumb it was grabbed, while dragging. */
  const grab = useRef<number | null>(null);

  const range = Math.max(0, scrollSize - viewportSize);
  const thumb =
    range === 0 || scrollSize === 0
      ? width
      : Math.max(1, Math.min(width, Math.round((width * viewportSize) / scrollSize)));
  const travel = Math.max(0, width - thumb);
  const start =
    range === 0 ? 0 : Math.round((travel * Math.min(position, range)) / range);

  const after = Math.max(0, width - start - thumb);

  const localX = (e: MouseEvent) => e.x - (ref.current?.x ?? 0);

  /** Scrolls so the thumb starts at cell `thumbStart`. */
  const moveThumbTo = (thumbStart: number) => {
    if (travel === 0) return;
    const clamped = Math.max(0, Math.min(travel, thumbStart));
    onScroll(Math.round((clamped / travel) * range));
  };

  return (
    <box
      ref={ref}
      flexGrow={1}
      flexShrink={1}
      height={1}
      flexDirection="row"
      onSizeChange={function (this: BoxRenderable) {
        setWidth(this.width);
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        const x = localX(e);
        if (x >= start && x < start + thumb) {
          grab.current = x - start;
        } else {
          // Click on the track: centre the thumb there.
          grab.current = Math.floor(thumb / 2);
          moveThumbTo(x - grab.current);
        }
      }}
      onMouseDrag={(e) => {
        e.stopPropagation();
        if (grab.current !== null) moveThumbTo(localX(e) - grab.current);
      }}
      onMouseDragEnd={() => {
        grab.current = null;
      }}
      onMouseUp={() => {
        grab.current = null;
      }}
    >
      {start > 0 && (
        <text selectable={false} fg={trackColor} content={HALF.repeat(start)} />
      )}
      {thumb > 0 && (
        <text selectable={false} fg={thumbColor} content={HALF.repeat(thumb)} />
      )}
      {after > 0 && (
        <text selectable={false} fg={trackColor} content={HALF.repeat(after)} />
      )}
    </box>
  );
}
