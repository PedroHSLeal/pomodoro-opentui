import { useState } from "react";
import { useKeyboard } from "@opentui/react";
import { TOKENS } from "./tokens";

export type TextFieldProps = {
  label: string;
  /** Initial text. */
  value: string;
  placeholder?: string;
  /** Has the keyboard. Only one field of a form is focused at a time. */
  focused: boolean;
  onChange: (value: string) => void;
  /** Enter in the field. */
  onSubmit?: () => void;
  /** Clicked: the form should focus this field. */
  onFocus?: () => void;
  maxLength?: number;
  /** Shown in `danger` under the field. */
  error?: string;
};

/** A labelled one-line input for dialogs (plan 02: inset `surface`). */
export function TextField({
  label,
  value,
  placeholder,
  focused,
  onChange,
  onSubmit,
  onFocus,
  maxLength,
  error,
}: TextFieldProps) {
  return (
    <box flexDirection="column" flexShrink={0}>
      <text
        fg={focused ? TOKENS.primary : TOKENS.text.muted}
        content={label}
        selectable={false}
      />
      <box onMouseDown={onFocus}>
        <input
          value={value}
          placeholder={placeholder}
          onInput={onChange}
          onSubmit={() => onSubmit?.()}
          maxLength={maxLength}
          focused={focused}
          backgroundColor={TOKENS.container.surface}
          focusedBackgroundColor={TOKENS.container.surface}
          textColor={TOKENS.primary}
          focusedTextColor={TOKENS.primary}
          placeholderColor={TOKENS.text.muted}
          cursorColor={TOKENS.primary}
        />
      </box>
      {error && <text fg={TOKENS.danger} content={error} />}
    </box>
  );
}

/**
 * Focus for a form of `count` fields: Tab / Shift+Tab move between them.
 * `next()` (Enter in a field) moves on, or calls `onLast` from the last one.
 */
export function useFormFocus(count: number, onLast: () => void) {
  const [index, setIndex] = useState(0);

  useKeyboard((key) => {
    if (key.name !== "tab") return;
    key.preventDefault();
    setIndex((i) => (i + (key.shift ? count - 1 : 1)) % count);
  });

  return {
    index,
    focus: setIndex,
    next: () => (index === count - 1 ? onLast() : setIndex(index + 1)),
  };
}
