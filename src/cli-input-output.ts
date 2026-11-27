import { parseArgs } from "util";
import { type PomodoroConfig } from "./models/countdown";
import { draftService } from "./services/drafts";
import { loadLayout } from "./services/layout";
import { parseLayout, validatePomodoro } from "./layout/parse";

export type CliInput = {
  pomodoro: string;
  "short-break": string;
  "long-break": string;
  interval: string;
  export: string;
};

export async function args() {
  const cliArgs = parseCliArgs();

  if (cliArgs.export) {
    const { copyDraft } = draftService();
    await copyDraft(cliArgs.export, process.cwd());
    process.exit();
  }

  // -p/-s/-l/-i are the defaults for every timer that does not set its own.
  const timerDefaults = parsePomodoro(cliArgs);
  const layout = parseLayout(await loadLayout(cliArgs.layout), timerDefaults);

  return { layout };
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
