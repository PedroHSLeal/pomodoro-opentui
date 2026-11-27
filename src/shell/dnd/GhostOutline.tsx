import { TOKENS } from "../../ui/tokens";
import type { Frame } from "../WidgetSlot";

/**
 * Corners of the cells a dragged or resized widget will take (plan 02,
 * "Ghost outline"). Only the corners are drawn, so the widget stays readable.
 */
export function GhostOutline({ frame }: { frame: Frame }) {
  const right = frame.left + frame.width - 1;
  const bottom = frame.top + frame.height - 1;
  const corners = [
    { x: frame.left, y: frame.top, glyph: "┌" },
    { x: right, y: frame.top, glyph: "┐" },
    { x: frame.left, y: bottom, glyph: "└" },
    { x: right, y: bottom, glyph: "┘" },
  ];

  return (
    <>
      {corners.map((c) => (
        <text
          key={c.glyph}
          position="absolute"
          left={c.x}
          top={c.y}
          zIndex={20}
          content={c.glyph}
          fg={TOKENS.dragIndicator}
          bg={TOKENS.shell.background}
          selectable={false}
        />
      ))}
    </>
  );
}
