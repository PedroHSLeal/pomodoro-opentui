import { useState } from "react";
import { Modal } from "../../ui/Modal";
import { Button } from "../../ui/Button";
import { TOKENS } from "../../ui/tokens";

export type NewDraftModalProps = {
  defaultName: string;
  onSubmit: (name: string) => void;
  onCancel: () => void;
};

export function NewDraftModal({
  defaultName,
  onSubmit,
  onCancel,
}: NewDraftModalProps) {
  const [name, setName] = useState("");

  const handleSubmit = () => {
    const trimmed = name.trim();
    onSubmit(trimmed.length > 0 ? trimmed : defaultName);
  };

  return (
    <Modal title="New draft">
      <text fg={TOKENS.text.muted} content="File name" />
      <input
        placeholder={defaultName}
        onInput={setName}
        onSubmit={handleSubmit}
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
        <Button label="Create" variant="primary" onPress={handleSubmit} />
      </box>
    </Modal>
  );
}
