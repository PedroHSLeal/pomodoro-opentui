import { CliError } from "../../models/error";
import type { RawSettings } from "../types";

export type PomodoroConfig = {
  /** Duration in minutes. */
  pomodoro: number;
  /** Duration in minutes. */
  shortBreak: number;
  /** Duration in minutes. */
  longBreak: number;
  /** A long break happens after every N completed pomodoros. */
  longBreakInterval: number;
};

/**
 * What a timer stores in layout.json. Durations it leaves out come from the
 * command line (`-p/-s/-l/-i`), so changing a flag changes every such timer.
 */
export type TimerSettings = Partial<PomodoroConfig> & { title?: string };

const NUMBER_SETTINGS = [
  "pomodoro",
  "shortBreak",
  "longBreak",
  "longBreakInterval",
] as const satisfies readonly (keyof PomodoroConfig)[];

let defaults: PomodoroConfig = {
  pomodoro: 15,
  shortBreak: 5,
  longBreak: 15,
  longBreakInterval: 3,
};

/** Set once at start-up from the command-line flags. */
export function setTimerDefaults(config: PomodoroConfig) {
  defaults = config;
}

/** A timer's settings with the command-line defaults filled in. */
export function resolveTimerConfig(settings: TimerSettings): PomodoroConfig {
  const config = { ...defaults };
  for (const key of NUMBER_SETTINGS) {
    if (settings[key] !== undefined) config[key] = settings[key];
  }
  return config;
}

/** Throws if any value of `config` is not a positive integer. */
export function validatePomodoro(
  config: Partial<PomodoroConfig>,
  path = "$",
): void {
  for (const [key, value] of Object.entries(config)) {
    if (value !== undefined && (!Number.isInteger(value) || value <= 0)) {
      throw new CliError(
        `${path}.${key} must be a positive integer, got ${JSON.stringify(value)}`,
      );
    }
  }
}

export function parseTimerSettings(
  raw: RawSettings,
  path: string,
): TimerSettings {
  const settings: TimerSettings = {};

  for (const key of NUMBER_SETTINGS) {
    if (raw[key] !== undefined) settings[key] = raw[key] as number;
  }
  validatePomodoro(settings, path);

  if (raw.title !== undefined) {
    if (typeof raw.title !== "string") {
      throw new CliError(`${path}.title must be a string`);
    }
    settings.title = raw.title;
  }

  return settings;
}
