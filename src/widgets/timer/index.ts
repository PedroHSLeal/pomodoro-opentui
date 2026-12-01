import type { WidgetDefinition } from "../types";
import { parseTimerSettings, type TimerSettings } from "./config";
import { TimerSettingsDialog } from "./TimerSettingsDialog";
import { TimerWidget } from "./TimerWidget";

export const timerWidget: WidgetDefinition<TimerSettings> = {
  apiVersion: 1,
  type: "timer",
  title: "Timer",
  description: "Pomodoro countdown with breaks",
  defaultSettings: {},
  // The small font fits in 20 columns; the block font needs 41 (37 + padding).
  minW: 20,
  minH: 6,
  defaultW: 6,
  // Topbar + padding + block-font time + gap + buttons = 11 rows, + 1 gap.
  defaultH: 12,
  parseSettings: parseTimerSettings,
  Component: TimerWidget,
  Settings: TimerSettingsDialog,
};
