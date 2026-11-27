import os from "node:os";
import path from "node:path";

const CONFIG_HOME = path.join(os.homedir(), ".config");

export const APP_NAME = "weeggi";

/** Root of everything weeggi stores: ~/.config/weeggi */
export const APP_FOLDER_PATH = path.join(CONFIG_HOME, APP_NAME);

/** Folder used before the rename; migrated on first run (see migrate.ts). */
export const LEGACY_FOLDER_PATH = path.join(CONFIG_HOME, "pomodoro");

/** Per-instance widget data: ~/.config/weeggi/widgets/<type>/<id>/ */
export function widgetFolderPath(type: string, id: string): string {
  return path.join(APP_FOLDER_PATH, "widgets", type, id);
}

/** Parent of every drafts widget's folder. */
export const DRAFTS_WIDGETS_PATH = path.join(
  APP_FOLDER_PATH,
  "widgets",
  "drafts",
);

/** Drafts folder of the pre-rename app, before it is moved into a widget. */
export const LEGACY_DRAFTS_PATH = path.join(APP_FOLDER_PATH, "drafts");
