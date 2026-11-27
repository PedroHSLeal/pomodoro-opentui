import { useEffect, useImperativeHandle, useRef, type RefObject } from "react";
import type { ScrollBoxRenderable, TextareaRenderable } from "@opentui/core";
import { TOKENS } from "../../ui/tokens";

export type DraftEditorHandle = {
  content: () => string;
};

/** A document loaded into the editor. A new object always replaces the text. */
export type LoadedDraft = { text: string };

export type DraftEditorProps = {
  loaded: LoadedDraft | null;
  focused: boolean;
  onEditorChange: () => void;
  ref: RefObject<DraftEditorHandle | null>;
};

export function DraftEditor({
  loaded,
  focused,
  ref,
  onEditorChange,
}: DraftEditorProps) {
  const scrollBoxRef = useRef<ScrollBoxRenderable>(null);
  const textAreaRef = useRef<TextareaRenderable>(null);

  useImperativeHandle(
    ref,
    () => ({
      content: () => textAreaRef.current!.plainText,
    }),
    [],
  );

  useEffect(() => {
    if (loaded) textAreaRef.current!.setText(loaded.text);
  }, [loaded]);

  // Only the editor of the active widget may hold keyboard focus.
  useEffect(() => {
    if (focused) textAreaRef.current?.focus();
    else textAreaRef.current?.blur();
  }, [focused]);

  return (
    <box paddingX={1} flexDirection="column" height="100%">
      <scrollbox
        ref={scrollBoxRef}
        flexDirection="row"
        scrollX
        scrollY
        onMouseScroll={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <textarea
          ref={textAreaRef}
          wrapMode="none"
          placeholder="Open or create a draft to start writing"
          placeholderColor={TOKENS.text.muted}
          textColor={TOKENS.primary}
          focusedTextColor={TOKENS.primary}
          cursorColor={TOKENS.primary}
          selectionBg={TOKENS.primary}
          selectionFg={TOKENS.onPrimary}
          onKeyDown={() => {
            onEditorChange();
          }}
          onMouseScroll={(e) => {
            e.stopPropagation();
          }}
        />
      </scrollbox>
    </box>
  );
}
