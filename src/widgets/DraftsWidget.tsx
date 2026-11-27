import { useCallback, useEffect, useRef, useState } from "react";
import {
  DraftEditor,
  type DraftEditorHandle,
  type LoadedDraft,
} from "../components/DraftEditor";
import { DraftExplorer } from "../components/DraftExplorer";
import { NewDraftModal } from "../components/modals/NewDraft";
import { DeleteDraftModal } from "../components/modals/DeleteDraft";
import { Show } from "../components/Show";
import { useDrafts } from "../context/draftsContext";
import { useIsActiveWidget } from "../context/focusContext";
import { useDebounce } from "../hooks/useDebounce";
import { useWidgetBreakpoints } from "../hooks/useWidgetBreakpoints";
import { borderColorFor } from "./WidgetFrame";
import { PALETTE } from "../color";
import type { DraftsProps } from "../layout/types";

type ModalState = { type: "new" } | { type: "delete"; name: string };

/**
 * Below this size the panels are just broken borders, so they are hidden.
 * Hidden, not unmounted: the editor keeps its unsaved text.
 */
const BREAKPOINTS = { hidden: { w: 30, h: 6 } };

type Props = {
  id: string;
  props: DraftsProps;
};

/** Editor + explorer pair. Each instance has its own open draft. */
export function DraftsWidget({ id, props }: Props) {
  const drafts = useDrafts();
  const isActive = useIsActiveWidget(id);
  const { hidden } = useWidgetBreakpoints(BREAKPOINTS);

  const [activeFile, setActiveFile] = useState<string | undefined>(props.file);
  const [loaded, setLoaded] = useState<LoadedDraft | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);

  const editorRef = useRef<DraftEditorHandle>(null);
  const isSaving = useRef(false);
  const prevFiles = useRef<string[]>([]);

  const openFile = useCallback(
    async (file: string) => {
      setActiveFile(file);
      setLoaded({ text: await drafts.readDraft(file) });
    },
    [drafts.readDraft],
  );

  // Open the draft given in the layout (it is created on the first save).
  useEffect(() => {
    if (props.file) openFile(props.file);
  }, []);

  // If another widget deleted the draft open here, close it.
  useEffect(() => {
    if (
      activeFile &&
      prevFiles.current.includes(activeFile) &&
      !drafts.files.includes(activeFile)
    ) {
      setActiveFile(undefined);
      setLoaded({ text: "" });
    }
    prevFiles.current = drafts.files;
  }, [drafts.files, activeFile]);

  const saveDraft = useDebounce(() => {
    if (activeFile && editorRef.current && !isSaving.current) {
      isSaving.current = true;

      drafts
        .writeDraft(activeFile, editorRef.current.content())
        .then(() => (isSaving.current = false));
    }
  }, 150);

  const handleCreate = async (name: string) => {
    await drafts.writeDraft(name, "");
    setActiveFile(name);
    setLoaded({ text: "" });
    setModal(null);
  };

  const handleConfirmDelete = async () => {
    if (modal?.type !== "delete") return;
    await drafts.deleteDraft(modal.name);
    setActiveFile(undefined);
    setLoaded({ text: "" });
    setModal(null);
  };

  const openDelete = () => {
    if (activeFile) setModal({ type: "delete", name: activeFile });
  };

  const borderColor = borderColorFor(isActive);

  return (
    <box flexDirection="column" flexGrow={1} visible={!hidden}>
      <box flexDirection="row" flexGrow={1}>
        <box
          title=" Editor "
          borderStyle="rounded"
          borderColor={borderColor}
          width="70%"
          paddingX={1}
        >
          <box backgroundColor={PALETTE.DARK_GRAY} padding={1} flexGrow={1}>
            <DraftEditor
              ref={editorRef}
              loaded={loaded}
              focused={isActive && modal === null}
              onEditorChange={saveDraft}
            />
          </box>
        </box>
        <box
          title=" Explorer "
          borderStyle="rounded"
          borderColor={borderColor}
          width="30%"
          paddingX={1}
        >
          <box backgroundColor={PALETTE.DARK_GRAY} padding={1} flexGrow={1}>
            <DraftExplorer
              files={drafts.files}
              activeFile={activeFile}
              onSelect={openFile}
              onNew={() => setModal({ type: "new" })}
              onDelete={openDelete}
            />
          </box>
        </box>
      </box>
      <Show when={modal?.type === "new"}>
        <NewDraftModal
          defaultName={`${Date.now()}.md`}
          onSubmit={handleCreate}
          onCancel={() => setModal(null)}
        />
      </Show>
      <Show when={modal?.type === "delete"}>
        <DeleteDraftModal
          name={modal?.type === "delete" ? modal.name : ""}
          onConfirm={handleConfirmDelete}
          onCancel={() => setModal(null)}
        />
      </Show>
    </box>
  );
}
