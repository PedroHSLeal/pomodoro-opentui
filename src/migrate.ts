import fs from "node:fs/promises";
import path from "node:path";

import {
  APP_FOLDER_PATH,
  LEGACY_DRAFTS_PATH,
  LEGACY_FOLDER_PATH,
  widgetFolderPath,
} from "./services/app-configs";
import { CliError } from "./models/error";

/**
 * Step 1 of the pomodoro -> weeggi migration, run before anything reads the
 * config folder: moves ~/.config/pomodoro to ~/.config/weeggi. Runs only when
 * the new folder does not exist yet, so it happens once.
 */
export async function migrateConfigFolder(): Promise<string | null> {
  if (
    (await fs.exists(APP_FOLDER_PATH)) ||
    !(await fs.exists(LEGACY_FOLDER_PATH))
  ) {
    return null;
  }

  try {
    await fs.rename(LEGACY_FOLDER_PATH, APP_FOLDER_PATH);
  } catch (error) {
    throw new CliError(
      `could not move '${LEGACY_FOLDER_PATH}' to '${APP_FOLDER_PATH}': ${(error as Error).message}`,
    );
  }

  return `moved your data from ${LEGACY_FOLDER_PATH} to ${APP_FOLDER_PATH}`;
}

/**
 * Step 2, run once the layout is known: moves the old shared `drafts/` folder
 * into the folder of the first drafts widget. Waits (does nothing) while the
 * layout has no drafts widget. A file that already exists in the widget folder
 * is left in the old folder instead of being overwritten.
 */
export async function migrateLegacyDrafts(
  firstDraftsWidgetId: string | undefined,
): Promise<string | null> {
  if (!firstDraftsWidgetId || !(await fs.exists(LEGACY_DRAFTS_PATH))) {
    return null;
  }

  const target = widgetFolderPath("drafts", firstDraftsWidgetId);
  await fs.mkdir(target, { recursive: true });

  const kept: string[] = [];
  for (const name of await fs.readdir(LEGACY_DRAFTS_PATH)) {
    const destination = path.join(target, name);
    if (await fs.exists(destination)) {
      kept.push(name);
      continue;
    }
    await fs.rename(path.join(LEGACY_DRAFTS_PATH, name), destination);
  }

  if (kept.length === 0) {
    await fs.rmdir(LEGACY_DRAFTS_PATH);
    return `moved your drafts into the drafts widget '${firstDraftsWidgetId}'`;
  }

  return `moved your drafts into the drafts widget '${firstDraftsWidgetId}'; ${kept.length} file(s) with names already in use were left in ${LEGACY_DRAFTS_PATH}`;
}
