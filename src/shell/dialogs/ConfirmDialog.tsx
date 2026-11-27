import { useKeyboard } from "@opentui/react";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { SPACING, TOKENS } from "../../ui/tokens";

/** A yes/no dialog for destructive actions. Enter confirms, Esc cancels. */
export function ConfirmDialog({
  title,
  lines,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  lines: string[];
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useKeyboard((key) => {
    if (key.name === "return") onConfirm();
  });

  return (
    <Modal title={title}>
      {lines.map((line, i) => (
        <text
          key={i}
          fg={i === 0 ? TOKENS.primary : TOKENS.text.muted}
          content={line}
        />
      ))}
      <box flexDirection="row" gap={SPACING.gap} justifyContent="flex-end">
        <Button label="Cancel" onPress={onCancel} />
        <Button label={confirmLabel} variant="danger" onPress={onConfirm} />
      </box>
    </Modal>
  );
}
