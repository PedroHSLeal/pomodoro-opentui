import fs from "node:fs/promises";
import path from "node:path";

import { POMODORO_FOLDER_PATH } from "./app-configs";
import { CliError } from "../models/error";
import { isPresetName, PRESETS } from "../layout/presets";

export const POMODORO_LAYOUT_PATH = path.join(
  POMODORO_FOLDER_PATH,
  "layout.json",
);

/**
 * Returns the raw (unvalidated) layout to use, in priority order:
 * 1. `--layout <preset|path>`
 * 2. ~/.config/pomodoro/layout.json
 * 3. the "default" preset
 */
export async function loadLayout(flag: string | undefined): Promise<unknown> {
  if (flag !== undefined) {
    if (isPresetName(flag)) return PRESETS[flag];
    return readLayoutFile(path.resolve(flag));
  }

  if (await fs.exists(POMODORO_LAYOUT_PATH)) {
    return readLayoutFile(POMODORO_LAYOUT_PATH);
  }

  return PRESETS.default;
}

async function readLayoutFile(filePath: string): Promise<unknown> {
  let text: string;
  try {
    text = await fs.readFile(filePath, { encoding: "utf-8" });
  } catch {
    throw new CliError(
      `could not read layout file '${filePath}' (presets: ${Object.keys(PRESETS).join(", ")})`,
    );
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new CliError(
      `invalid JSON in layout file '${filePath}': ${(error as Error).message}`,
    );
  }
}
