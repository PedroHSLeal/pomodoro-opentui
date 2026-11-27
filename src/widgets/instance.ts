import fs from "node:fs/promises";
import { createContext, useContext, useMemo } from "react";
import { widgetFolderPath } from "../services/app-configs";

export type WidgetIdentity = { id: string; type: string };

/** Which widget instance is being rendered (set by the shell). */
export const WidgetInstanceContext = createContext<WidgetIdentity | null>(null);

export type WidgetStorage = {
  /** ~/.config/weeggi/widgets/<type>/<instanceId>/ (may not exist yet). */
  folder: string;
  /** Creates the folder if needed and returns it. */
  ensure: () => Promise<string>;
};

/**
 * The widget's own data folder (plan 01, `useWidgetStorage`). Removing the
 * widget moves this folder to the trash.
 */
export function useWidgetStorage(): WidgetStorage {
  const identity = useContext(WidgetInstanceContext);
  if (!identity) {
    throw new Error("useWidgetStorage must be used inside a widget");
  }

  return useMemo(() => {
    const folder = widgetFolderPath(identity.type, identity.id);
    return {
      folder,
      ensure: async () => {
        await fs.mkdir(folder, { recursive: true });
        return folder;
      },
    };
  }, [identity.type, identity.id]);
}
