import os from "node:os";
import path from "node:path";

export const POMODORO_FOLDER_PATH = path.join(
  os.homedir(),
  ".config",
  "pomodoro",
);
