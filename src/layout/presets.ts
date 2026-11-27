/**
 * Built-in layouts, in the same raw JSON shape a user writes in layout.json.
 * They go through `parseLayout` like any user layout.
 */
export const PRESETS = {
  default: {
    split: "column",
    children: [
      { widget: "timer", size: 15, props: { title: "Pomodoro" } },
      { widget: "drafts" },
    ],
  },
  timer: {
    split: "column",
    children: [{ widget: "timer", props: { title: "Pomodoro" } }],
  },
  drafts: {
    split: "column",
    children: [{ widget: "drafts" }],
  },
} as const;

export type PresetName = keyof typeof PRESETS;

export function isPresetName(value: string): value is PresetName {
  return Object.hasOwn(PRESETS, value);
}
