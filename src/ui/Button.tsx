import { useState } from "react";
import { TextAttributes, type ColorInput } from "@opentui/core";
import { TOKENS } from "./tokens";

export type ButtonVariant = "primary" | "secondary" | "danger";

export type ButtonProps = {
  label: string;
  variant?: ButtonVariant;
  disabled?: boolean;
  onPress?: () => void;
  /** Take the remaining width of the row (label stays centred). */
  grow?: boolean;
};

type Colors = { fg: ColorInput; bg: ColorInput; bold?: boolean };

/** Plan 02, "Components inside the container". */
function colorsFor(
  variant: ButtonVariant,
  hovered: boolean,
  pressed: boolean,
  disabled: boolean,
): Colors {
  if (disabled) {
    return { fg: TOKENS.text.disabled, bg: TOKENS.container.surface };
  }

  switch (variant) {
    case "primary":
      if (pressed) {
        return { fg: TOKENS.onPrimary, bg: TOKENS.primary, bold: true };
      }
      return {
        fg: TOKENS.onPrimary,
        bg: hovered ? TOKENS.text.muted : TOKENS.primary,
      };
    case "secondary":
      return hovered
        ? { fg: TOKENS.onPrimary, bg: TOKENS.primary }
        : { fg: TOKENS.primary, bg: TOKENS.container.surface };
    case "danger":
      return hovered
        ? { fg: TOKENS.primary, bg: TOKENS.danger }
        : { fg: TOKENS.danger, bg: TOKENS.container.surface };
  }
}

/**
 * One-row button with one space of padding on each side. Use at most one
 * primary button per row; the others are secondary.
 */
export function Button({
  label,
  variant = "secondary",
  disabled = false,
  onPress,
  grow = false,
}: ButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  const { fg, bg, bold } = colorsFor(variant, hovered, pressed, disabled);

  return (
    <box
      height={1}
      flexShrink={0}
      flexGrow={grow ? 1 : 0}
      flexDirection="row"
      justifyContent="center"
      backgroundColor={bg}
      onMouseDown={() => {
        if (disabled) return;
        setPressed(true);
        onPress?.();
      }}
      onMouseUp={() => setPressed(false)}
      onMouseOver={() => setHovered(true)}
      onMouseOut={() => {
        setHovered(false);
        setPressed(false);
      }}
    >
      <text
        fg={fg}
        content={` ${label} `}
        attributes={bold ? TextAttributes.BOLD : TextAttributes.NONE}
      />
    </box>
  );
}
