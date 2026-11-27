/**
 * Built-in layouts, in the same raw JSON shape a user writes in layout.json.
 * They go through `parseLayout` like any user layout.
 *
 * Widget ids are fixed: a drafts widget's folder is named after its id, so
 * every preset with a drafts widget shows the same drafts.
 */
export const PRESETS = {
  default: {
    split: "column",
    children: [
      {
        id: "w_timer",
        widget: "timer",
        size: 11,
        props: { title: "Pomodoro" },
      },
      { id: "w_drafts", widget: "drafts" },
    ],
  },
  timer: {
    split: "column",
    children: [
      { id: "w_timer", widget: "timer", props: { title: "Pomodoro" } },
    ],
  },
  drafts: {
    split: "column",
    children: [{ id: "w_drafts", widget: "drafts" }],
  },
} as const;

export type PresetName = keyof typeof PRESETS;

export function isPresetName(value: string): value is PresetName {
  return Object.hasOwn(PRESETS, value);
}
