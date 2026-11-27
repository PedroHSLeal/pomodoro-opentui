import { useCallback, useEffect, useRef, useState } from "react";
import {
  DraftEditor,
  type DraftEditorHandle,
  type LoadedDraft,
} from "./DraftEditor";
import { DraftExplorer } from "./DraftExplorer";
import { NewDraftModal } from "./NewDraftModal";
import { DeleteDraftModal } from "./DeleteDraftModal";
import { DraftsProvider, useDrafts } from "./draftsContext";
import { Show } from "../../ui/Show";
import { useDebounce } from "../../hooks/useDebounce";
import { useWidgetBreakpoints } from "../../hooks/useWidgetBreakpoints";
import { useWidgetTopbar } from "../../ui/WidgetContainer";
import { SPACING, TOKENS } from "../../ui/tokens";
import type { WidgetProps } from "../types";

export type DraftsSettings = {
  /** Draft opened when the widget starts; updated when another one is opened. */
  file?: string;
};

type ModalState = { type: "new" } | { type: "delete"; name: string };

/**
 * Content widths: below `noExplorer` only the editor is shown (hidden, not
 * unmounted, so nothing is lost); below `compact` the explorer uses short
 * button labels.
 */
const BREAKPOINTS = { noExplorer: { w: 40 }, compact: { w: 90 } };

type Props = WidgetProps<DraftsSettings>;

/**
 * Editor + explorer pair. Each instance owns its drafts: its own folder
 * (widgets/drafts/<id>/), file list and open draft.
 */
export function DraftsWidget(props: Props) {
  return (
    <DraftsProvider widgetId={props.instanceId}>
      <DraftsWidgetBody {...props} />
    </DraftsProvider>
  );
}

function DraftsWidgetBody({ settings, updateSettings, isFocused }: Props) {
  const drafts = useDrafts();
  const { noExplorer, compact } = useWidgetBreakpoints(BREAKPOINTS);

  const [activeFile, setActiveFile] = useState<string | undefined>(
    settings.file,
  );
  const [loaded, setLoaded] = useState<LoadedDraft | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);

  const editorRef = useRef<DraftEditorHandle>(null);
  const isSaving = useRef(false);

  // Remember the open draft in layout.json so it reopens next time.
  const selectFile = (file: string | undefined) => {
    setActiveFile(file);
    if (file !== settings.file) updateSettings({ ...settings, file });
  };

  const openFile = useCallback(
    async (file: string) => {
      selectFile(file);
      setLoaded({ text: await drafts.readDraft(file) });
    },
    [drafts.readDraft, settings],
  );

  // Open the draft given in the layout (it is created on the first save).
  useEffect(() => {
    if (settings.file) openFile(settings.file);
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
    selectFile(name);
    setLoaded({ text: "" });
    setModal(null);
  };

  const handleConfirmDelete = async () => {
    if (modal?.type !== "delete") return;
    await drafts.deleteDraft(modal.name);
    selectFile(undefined);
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
            focused={isFocused && modal === null}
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
