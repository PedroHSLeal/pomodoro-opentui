import { useState } from "react";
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

/** List item (plan 02): hover = surface, selected = primary / onPrimary. */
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

  const bg = active
    ? TOKENS.primary
    : hovered
      ? TOKENS.container.surface
      : "transparent";
  const fg = active ? TOKENS.onPrimary : TOKENS.primary;

  return (
    <text
      id={name}
      content={` ${name}`}
      bg={bg}
      fg={fg}
      wrapMode="none"
      onMouseDown={onSelect}
      onMouseOver={() => setHovered(true)}
      onMouseOut={() => setHovered(false)}
    />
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
        <scrollbox scrollX scrollY flexGrow={1}>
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
