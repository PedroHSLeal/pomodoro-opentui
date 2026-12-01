import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import { draftService } from "../../services/drafts";

/**
 * Draft files of ONE drafts widget + their file I/O. Each drafts widget
 * renders its own provider, scoped to its folder (widgets/drafts/<id>/, or
 * the one chosen in its settings).
 */
type DraftsState = {
  files: string[];
  error: Error | null;
};

type DraftsAction =
  | { type: "SET_FILES"; files: string[] }
  | { type: "ADD_FILE"; file: string }
  | { type: "REMOVE_FILE"; file: string }
  | { type: "SET_ERROR"; error: Error | null };

function reducer(state: DraftsState, action: DraftsAction): DraftsState {
  switch (action.type) {
    case "SET_FILES":
      return { ...state, files: action.files };
    case "ADD_FILE":
      return state.files.includes(action.file)
        ? state
        : { ...state, files: [...state.files, action.file] };
    case "REMOVE_FILE":
      return { ...state, files: state.files.filter((f) => f !== action.file) };
    case "SET_ERROR":
      return { ...state, error: action.error };
    default:
      return state;
  }
}

type DraftsContext = {
  /** The folder shown. */
  folder: string;
  files: string[];
  error: Error | null;
  writeDraft: (fileName: string, content: string) => Promise<void>;
  deleteDraft: (fileName: string) => Promise<void>;
  readDraft: (fileName: string) => Promise<string>;
};

const DraftsContext = createContext<DraftsContext | null>(null);

export function DraftsProvider({
  widgetId,
  folder,
  children,
}: {
  widgetId: string;
  /** The folder chosen in the settings; its own folder when undefined. */
  folder?: string;
  children: ReactNode;
}) {
  const draftsService = useMemo(
    () => draftService(widgetId, folder),
    [widgetId, folder],
  );

  const [state, dispatch] = useReducer(reducer, {
    files: [],
    error: null,
  });

  const handleError = useCallback((err: unknown) => {
    dispatch({
      type: "SET_ERROR",
      error: err instanceof Error ? err : new Error(String(err)),
    });
  }, []);

  const loadFiles = useCallback(async () => {
    try {
      const files = await draftsService.getDraftsFiles();
      dispatch({ type: "SET_FILES", files });
    } catch (err) {
      handleError(err);
    }
  }, [draftsService, handleError]);

  const writeDraft = useCallback(
    async (fileName: string, content: string) => {
      try {
        await draftsService.writeDraft(fileName, content);
        dispatch({ type: "ADD_FILE", file: fileName });
      } catch (err) {
        handleError(err);
      }
    },
    [draftsService, handleError],
  );

  const deleteDraft = useCallback(
    async (fileName: string) => {
      try {
        await draftsService.deleteDraft(fileName);
        dispatch({ type: "REMOVE_FILE", file: fileName });
      } catch (err) {
        handleError(err);
      }
    },
    [draftsService, handleError],
  );

  const readDraft = useCallback(
    async (fileName: string) => {
      try {
        return await draftsService.readDraft(fileName);
      } catch (err) {
        handleError(err);
        return "";
      }
    },
    [draftsService, handleError],
  );

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const value = useMemo<DraftsContext>(
    () => ({
      folder: draftsService.folder,
      files: state.files,
      error: state.error,
      writeDraft,
      deleteDraft,
      readDraft,
    }),
    [
      draftsService.folder,
      state.files,
      state.error,
      writeDraft,
      deleteDraft,
      readDraft,
    ],
  );

  return <DraftsContext value={value}>{children}</DraftsContext>;
}

export function useDrafts(): DraftsContext {
  const ctx = useContext(DraftsContext);
  if (!ctx) {
    throw new Error("useDrafts must be used within a DraftsProvider");
  }
  return ctx;
}
