import { useCallback, useEffect, useRef, useState } from "react";
import {
  DraftEditor,
  type DraftEditorHandle,
  type LoadedDraft,
} from "../components/DraftEditor";
import { DraftExplorer } from "../components/DraftExplorer";
import { NewDraftModal } from "../components/modals/NewDraft";
import { DeleteDraftModal } from "../components/modals/DeleteDraft";
import { Show } from "../ui/Show";
import { DraftsProvider, useDrafts } from "../context/draftsContext";
import { useIsActiveWidget } from "../context/focusContext";
import { useDebounce } from "../hooks/useDebounce";
import { useWidgetBreakpoints } from "../hooks/useWidgetBreakpoints";
import { useWidgetTopbar } from "../ui/WidgetContainer";
import { SPACING, TOKENS } from "../ui/tokens";
import type { DraftsProps } from "../layout/types";

type ModalState = { type: "new" } | { type: "delete"; name: string };

/**
 * Content widths: below `noExplorer` only the editor is shown (hidden, not
 * unmounted, so nothing is lost); below `compact` the explorer uses short
 * button labels.
 */
const BREAKPOINTS = { noExplorer: { w: 40 }, compact: { w: 90 } };

type Props = {
  id: string;
  props: DraftsProps;
};

/**
 * Editor + explorer pair. Each instance owns its drafts: its own folder
 * (widgets/drafts/<id>/), file list and open draft.
 */
export function DraftsWidget({ id, props }: Props) {
  return (
    <DraftsProvider widgetId={id}>
      <DraftsWidgetBody id={id} props={props} />
    </DraftsProvider>
  );
}

function DraftsWidgetBody({ id, props }: Props) {
  const drafts = useDrafts();
  const isActive = useIsActiveWidget(id);
  const { noExplorer, compact } = useWidgetBreakpoints(BREAKPOINTS);

  const [activeFile, setActiveFile] = useState<string | undefined>(props.file);
  const [loaded, setLoaded] = useState<LoadedDraft | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);

  const editorRef = useRef<DraftEditorHandle>(null);
  const isSaving = useRef(false);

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

  useWidgetTopbar(activeFile ? `Drafts · ${activeFile}` : "Drafts");

  return (
    <box flexDirection="column" flexGrow={1}>
      <box flexDirection="row" flexGrow={1} gap={SPACING.gap}>
        <box
          flexGrow={1}
          flexShrink={1}
          backgroundColor={TOKENS.container.surface}
        >
          <DraftEditor
            ref={editorRef}
            loaded={loaded}
            focused={isActive && modal === null}
            onEditorChange={saveDraft}
          />
        </box>
        <box width="30%" flexShrink={0} visible={!noExplorer}>
          <DraftExplorer
            files={drafts.files}
            activeFile={activeFile}
            compact={compact}
            onSelect={openFile}
            onNew={() => setModal({ type: "new" })}
            onDelete={openDelete}
          />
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
