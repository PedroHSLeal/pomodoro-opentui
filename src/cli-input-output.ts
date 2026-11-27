import { parseArgs } from "util";
import { exportDraft } from "./services/drafts";
import { loadLayout } from "./shell/layout/layoutService";
import {
  setTimerDefaults,
  validatePomodoro,
  type PomodoroConfig,
} from "./widgets/timer/config";
import { migrateConfigFolder, migrateLegacyDrafts } from "./migrate";

export type CliInput = {
  pomodoro: string;
  "short-break": string;
  "long-break": string;
  interval: string;
  export: string;
};

export async function args() {
  const cliArgs = parseCliArgs();
  const notices: string[] = [];

  // Must run before anything reads ~/.config/weeggi (layout, drafts).
  const moved = await migrateConfigFolder();
  if (moved) notices.push(moved);

  if (cliArgs.export) {
    await exportDraft(cliArgs.export, process.cwd());
    process.exit();
  }

  // -p/-s/-l/-i are the defaults for every timer that does not set its own.
  setTimerDefaults(parsePomodoro(cliArgs));

  const loaded = await loadLayout(cliArgs.layout);
  notices.push(...loaded.notices);

  const firstDrafts = loaded.layout.tabs
    .flatMap((tab) => tab.widgets)
    .find((w) => w.type === "drafts");
  const movedDrafts = await migrateLegacyDrafts(firstDrafts?.id);
  if (movedDrafts) notices.push(movedDrafts);

  return { loaded, notices };
}

function parseCliArgs() {
  const { values } = parseArgs({
    args: Bun.argv,
    options: {
      pomodoro: { type: "string", short: "p", default: "15" },
      "short-break": { type: "string", short: "s", default: "5" },
      "long-break": { type: "string", short: "l", default: "15" },
      interval: { type: "string", short: "i", default: "3" },
      export: { type: "string", short: "e" },
      layout: { type: "string" },
    },
    strict: true,
    allowPositionals: true,
  });

  return values;
}

function parsePomodoro(cliArgs: ReturnType<typeof parseCliArgs>) {
  const config: PomodoroConfig = {
    pomodoro: parseInt(cliArgs.pomodoro),
    shortBreak: parseInt(cliArgs["short-break"]),
    longBreak: parseInt(cliArgs["long-break"]),
    longBreakInterval: parseInt(cliArgs.interval),
  };

  validatePomodoro(config);

  return config;
}
