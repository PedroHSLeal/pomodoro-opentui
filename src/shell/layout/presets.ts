import { LAYOUT_VERSION } from "./types";

/**
 * Built-in layouts, in the raw shape of layout.json. They go through
 * `parseLayoutFile` like any user layout.
 *
 * The widget ids are fixed: a drafts widget's folder is named after its id,
 * and drafts migrated from the old app live in `w_drafts`.
 */
function single(widgets: { id: string; type: string; settings?: object }[]) {
  return {
    version: LAYOUT_VERSION,
    activeTab: "t_main",
    tabs: [{ id: "t_main", name: "Main", widgets }],
  };
}

export const PRESETS = {
  /** Used when there is no layout.json: a timer above a drafts widget. */
  default: {
    version: LAYOUT_VERSION,
    activeTab: "t_main",
    tabs: [
      {
        id: "t_main",
        name: "Main",
        widgets: [
          { id: "w_timer", type: "timer", settings: { title: "Pomodoro" } },
          { id: "w_drafts", type: "drafts" },
        ],
        layouts: {
          12: [
            { id: "w_timer", x: 0, y: 0, w: 12, h: 12 },
            { id: "w_drafts", x: 0, y: 12, w: 12, h: 20 },
          ],
        },
      },
    ],
  },
  timer: single([
    { id: "w_timer", type: "timer", settings: { title: "Pomodoro" } },
  ]),
  drafts: single([{ id: "w_drafts", type: "drafts" }]),
} as const;

export type PresetName = keyof typeof PRESETS;

export function isPresetName(value: string): value is PresetName {
  return Object.hasOwn(PRESETS, value);
}
