import fs from "node:fs/promises";
import path from "node:path";

import { APP_FOLDER_PATH, widgetFolderPath } from "./app-configs";

/** ~/.config/weeggi/trash: removed widgets. Nothing empties it. */
export const TRASH_PATH = path.join(APP_FOLDER_PATH, "trash");

/** Written next to the widget's files so it can be restored by hand. */
export const TRASH_INFO_FILE = ".weeggi-widget.json";

export type TrashedWidget = {
  id: string;
  type: string;
  settings: Record<string, unknown>;
  /** Name of the tab it was on. */
  tab: string;
};

/**
 * Moves a removed widget's data folder (widgets/<type>/<id>/) to
 * trash/<id>/ and writes what is needed to put it back (type, settings,
 * tab) beside it. A widget without data still gets the info file.
 * Returns the trash folder.
 */
export async function moveToTrash(widget: TrashedWidget): Promise<string> {
  await fs.mkdir(TRASH_PATH, { recursive: true });
  const target = await freeFolder(path.join(TRASH_PATH, widget.id));

  const data = widgetFolderPath(widget.type, widget.id);
  if (await fs.exists(data)) {
    await fs.rename(data, target);
  } else {
    await fs.mkdir(target, { recursive: true });
  }

  const info = { ...widget, removedAt: new Date().toISOString() };
  await fs.writeFile(
    path.join(target, TRASH_INFO_FILE),
    JSON.stringify(info, null, 2) + "\n",
    { encoding: "utf-8" },
  );
  return target;
}

/** `base`, or `base-2`, `base-3`... if a widget with that id was trashed before. */
async function freeFolder(base: string): Promise<string> {
  if (!(await fs.exists(base))) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`;
    if (!(await fs.exists(candidate))) return candidate;
  }
}
