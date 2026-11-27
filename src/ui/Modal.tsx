import type { ReactNode } from "react";
import { TextAttributes } from "@opentui/core";
import { SPACING, TOKENS } from "./tokens";

export type ModalProps = {
  title: string;
  children: ReactNode;
};

/**
 * Dialog drawn like a widget (plan 02): blue topbar with the dialog title
 * above a gray body, on an overlay of the shell background.
 */
export function Modal({ title, children }: ModalProps) {
  return (
    <box
      position="absolute"
      top={0}
      left={0}
      width="100%"
      height="100%"
      zIndex={10}
      backgroundColor={TOKENS.shell.background}
      justifyContent="center"
      alignItems="center"
    >
      <box width="60%" minWidth={30} maxWidth={60} flexDirection="column">
        <box
          height={1}
          paddingX={1}
          flexShrink={0}
          backgroundColor={TOKENS.container.topbarFocused}
        >
          <text
            fg={TOKENS.container.topbarText}
            attributes={TextAttributes.BOLD}
            content={title}
          />
        </box>
        <box
          flexDirection="column"
          gap={SPACING.gap}
          paddingX={SPACING.bodyX}
          paddingY={SPACING.bodyY}
          backgroundColor={TOKENS.container.body}
        >
          {children}
        </box>
      </box>
    </box>
  );
}
