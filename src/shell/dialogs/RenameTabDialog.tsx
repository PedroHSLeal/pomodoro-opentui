import { useState } from "react";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { TOKENS } from "../../ui/tokens";

const MAX_NAME = 30;

export function RenameTabDialog({
  name,
  onSubmit,
  onCancel,
}: {
  name: string;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState("");

  const submit = () => {
    const trimmed = value.trim().slice(0, MAX_NAME);
    // Empty keeps the current name.
    if (trimmed.length > 0) onSubmit(trimmed);
    else onCancel();
  };

  return (
    <Modal title="Rename tab">
      <text fg={TOKENS.text.muted} content="Name" />
      <input
        placeholder={name}
        onInput={setValue}
        onSubmit={submit}
        maxLength={MAX_NAME}
        focused
        backgroundColor={TOKENS.container.surface}
        focusedBackgroundColor={TOKENS.container.surface}
        textColor={TOKENS.primary}
        focusedTextColor={TOKENS.primary}
        placeholderColor={TOKENS.text.muted}
        cursorColor={TOKENS.primary}
      />
      <box flexDirection="row" gap={1} justifyContent="flex-end">
        <Button label="Cancel" onPress={onCancel} />
        <Button label="Rename" variant="primary" onPress={submit} />
      </box>
    </Modal>
  );
}
