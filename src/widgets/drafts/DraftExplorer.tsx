import { useState } from "react";
import type { BoxRenderable } from "@opentui/core";
import { Button } from "../../ui/Button";
import { SPACING, TOKENS } from "../../ui/tokens";

export type DraftExplorerProps = {
  files: string[];
  activeFile: string | undefined;
  /** Short button labels for narrow widgets. */
  compact: boolean;
  onSelect: (file: string) => void;
  onNew: () => void;
  onDelete: () => void;
};

/** `name`, shortened with `…` to fit `room` cells. */
function fit(name: string, room: number): string {
  if (room <= 0 || name.length <= room) return name;
  return room === 1 ? "…" : name.slice(0, room - 1) + "…";
}

/**
 * List item (plan 02): hover = surface, selected = primary / onPrimary. The
 * name is centred in the row, shortened with `…` when it does not fit (the
 * open draft's full name is in the widget title).
 */
function FileItem({
  name,
  active,
  onSelect,
}: {
  name: string;
  active: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  /** The row's own width (the list's scrollbar is not part of it). */
  const [width, setWidth] = useState(0);

  const bg = active
    ? TOKENS.primary
    : hovered
      ? TOKENS.container.surface
      : "transparent";
  const fg = active ? TOKENS.onPrimary : TOKENS.primary;

  return (
    <box
      id={name}
      height={1}
      flexShrink={0}
      flexDirection="row"
      justifyContent="center"
      backgroundColor={bg}
      onSizeChange={function (this: BoxRenderable) {
        setWidth(this.width);
      }}
      onMouseDown={onSelect}
      onMouseOver={() => setHovered(true)}
      onMouseOut={() => setHovered(false)}
    >
      <text
        // One space each side, inside the highlight.
        content={` ${fit(name, width - 2)} `}
        fg={fg}
        wrapMode="none"
        selectable={false}
      />
    </box>
  );
}

export function DraftExplorer({
  files,
  activeFile,
  compact,
  onSelect,
  onNew,
  onDelete,
}: DraftExplorerProps) {
  return (
    <box flexDirection="column" flexGrow={1} gap={SPACING.gap}>
      <box flexDirection="row" gap={SPACING.gap} flexShrink={0}>
        <Button label={compact ? "New" : "New draft"} onPress={onNew} />
        <Button
          label={compact ? "Delete" : "Delete draft"}
          variant="danger"
          disabled={activeFile === undefined}
          onPress={onDelete}
        />
      </box>
      {files.length === 0 ? (
        <text fg={TOKENS.text.muted} content="No drafts yet" />
      ) : (
        <scrollbox
          scrollY
          flexGrow={1}
          scrollbarOptions={{
            trackOptions: {
              backgroundColor: TOKENS.scrollbar.track,
              foregroundColor: TOKENS.scrollbar.thumb,
            },
          }}
        >
          {files.map((name) => (
            <FileItem
              key={name}
              name={name}
              active={name === activeFile}
              onSelect={() => onSelect(name)}
            />
          ))}
        </scrollbox>
      )}
    </box>
  );
}
