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

type Colors = { fg: ColorInput; bg: ColorInput };

/**
 * Plan 02, "Components inside the container". The background never changes
 * with the mouse: hovering only makes the label bold.
 */
function colorsFor(variant: ButtonVariant, disabled: boolean): Colors {
  if (disabled) {
    return { fg: TOKENS.text.disabled, bg: TOKENS.container.surface };
  }

  switch (variant) {
    case "primary":
      return { fg: TOKENS.onPrimary, bg: TOKENS.primary };
    case "secondary":
      return { fg: TOKENS.primary, bg: TOKENS.container.surface };
    case "danger":
      return { fg: TOKENS.danger, bg: TOKENS.container.surface };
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

  const { fg, bg } = colorsFor(variant, disabled);
  const bold = hovered && !disabled;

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
        onPress?.();
      }}
      onMouseOver={() => setHovered(true)}
      onMouseOut={() => setHovered(false)}
    >
      <text
        fg={fg}
        content={` ${label} `}
        attributes={bold ? TextAttributes.BOLD : TextAttributes.NONE}
      />
    </box>
  );
}
