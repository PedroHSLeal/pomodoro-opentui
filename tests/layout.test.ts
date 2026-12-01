import { describe, expect, test } from "bun:test";
import { parseLayoutFile } from "../src/shell/layout/parse";
import { resolveLayout } from "../src/shell/layout/resolve";
import { layoutReducer } from "../src/shell/layout/store";
import { serialize } from "../src/shell/layout/layoutService";
import { PRESETS } from "../src/shell/layout/presets";
import { readingOrder } from "../src/shell/grid/engine";

const oneTab = (widgets: object[], layouts?: object) => ({
  version: 1,
  tabs: [{ id: "t_a", name: "A", widgets, layouts }],
});

describe("parseLayoutFile", () => {
  test("accepts the default preset unchanged", () => {
    const { layout, changed } = parseLayoutFile(
      structuredClone(PRESETS.default),
    );
    expect(changed).toBe(false);
    expect(layout.tabs[0]!.widgets.map((w) => w.id)).toEqual([
      "w_timer",
      "w_drafts",
    ]);
  });

  test("generates missing ids and asks to write back", () => {
    const { layout, changed } = parseLayoutFile(oneTab([{ type: "timer" }]));
    expect(changed).toBe(true);
    expect(layout.tabs[0]!.widgets[0]!.id).toMatch(/^w_[a-z0-9]{5}$/);
  });

  test("reports the path of the wrong field", () => {
    expect(() =>
      parseLayoutFile(
        oneTab([{ id: "a", type: "timer", settings: { pomodoro: -1 } }]),
      ),
    ).toThrow(
      "$.tabs[0].widgets[0].settings.pomodoro must be a positive integer, got -1",
    );

    expect(() =>
      parseLayoutFile(
        oneTab([
          { id: "a", type: "timer" },
          { id: "a", type: "drafts" },
        ]),
      ),
    ).toThrow('$.tabs[0].widgets[1].id "a" is used more than once');

    expect(() =>
      parseLayoutFile(
        oneTab([{ id: "a", type: "timer" }], {
          12: [{ id: "a", x: 8, y: 0, w: 6, h: 4 }],
        }),
      ),
    ).toThrow("does not fit in 12 columns");

    expect(() => parseLayoutFile({ version: 2, tabs: [] })).toThrow(
      "newer weeggi",
    );
  });

  test("drafts settings: the open draft and whether the list is shown", () => {
    const { layout } = parseLayoutFile(
      oneTab([
        { id: "a", type: "drafts", settings: { file: "b.md", showList: false } },
      ]),
    );
    expect(layout.tabs[0]!.widgets[0]!.settings).toEqual({
      file: "b.md",
      showList: false,
    });

    expect(() =>
      parseLayoutFile(
        oneTab([{ id: "a", type: "drafts", settings: { showList: "no" } }]),
      ),
    ).toThrow("$.tabs[0].widgets[0].settings.showList must be true or false");
  });

  test("drafts settings: a chosen folder is absolute or starts with ~", () => {
    const { layout } = parseLayoutFile(
      oneTab([{ id: "a", type: "drafts", settings: { folder: "~/notes" } }]),
    );
    expect(layout.tabs[0]!.widgets[0]!.settings).toEqual({ folder: "~/notes" });

    expect(() =>
      parseLayoutFile(
        oneTab([{ id: "a", type: "drafts", settings: { folder: "notes" } }]),
      ),
    ).toThrow(
      '$.tabs[0].widgets[0].settings.folder must be an absolute path or start with ~, got "notes"',
    );
  });

  test("keeps widgets of unknown types with their settings", () => {
    const { layout } = parseLayoutFile(
      oneTab([{ id: "x", type: "clock", settings: { tz: "UTC" } }]),
    );
    expect(layout.tabs[0]!.widgets[0]).toEqual({
      id: "x",
      type: "clock",
      settings: { tz: "UTC" },
    });
  });

  test("converts the old split tree, keeping position ids", () => {
    const { layout, changed } = parseLayoutFile({
      split: "column",
      children: [
        {
          split: "row",
          size: 15,
          children: [
            { widget: "timer" },
            { widget: "timer", props: { pomodoro: 50 } },
          ],
        },
        { id: "notes", widget: "drafts" },
      ],
    });
    expect(changed).toBe(true);
    const tab = layout.tabs[0]!;
    expect(tab.widgets.map((w) => w.id)).toEqual(["0.0.0", "0.0.1", "notes"]);
    expect(tab.widgets[1]!.settings).toEqual({ pomodoro: 50 });
    expect(tab.layouts[12]).toEqual([
      { id: "0.0.0", x: 0, y: 0, w: 6, h: 12 },
      { id: "0.0.1", x: 6, y: 0, w: 6, h: 12 },
      { id: "notes", x: 0, y: 12, w: 12, h: 20 },
    ]);
  });
});

describe("resolveLayout", () => {
  const { layout } = parseLayoutFile(
    oneTab(
      [
        { id: "a", type: "timer" },
        { id: "b", type: "timer" },
        { id: "c", type: "drafts" },
      ],
      {
        12: [
          { id: "a", x: 0, y: 0, w: 6, h: 12 },
          { id: "b", x: 6, y: 0, w: 6, h: 12 },
          { id: "c", x: 0, y: 12, w: 12, h: 20 },
        ],
      },
    ),
  );
  const tab = layout.tabs[0]!;

  test("uses the saved layout at its breakpoint", () => {
    expect(resolveLayout(tab, 12, 200)).toEqual(tab.layouts[12]!);
  });

  test("derives narrower breakpoints by scaling", () => {
    expect(resolveLayout(tab, 6, 100).find((p) => p.id === "b")).toMatchObject({
      x: 3,
      w: 3,
      y: 0,
    });
  });

  test("stacks in reading order at 1 column", () => {
    const one = resolveLayout(tab, 1, 40);
    expect(readingOrder(one)).toEqual(["a", "b", "c"]);
    expect(one.every((p) => p.x === 0 && p.w === 1)).toBe(true);
  });

  test("never shrinks below the minimum width", () => {
    const { layout: l } = parseLayoutFile(
      oneTab([{ id: "d", type: "drafts" }], {
        12: [{ id: "d", x: 0, y: 0, w: 3, h: 20 }],
      }),
    );
    // 3 of 12 columns scales to 1 of 4; at 60 cells a column is 15 wide and
    // drafts needs 40 + gap, so 3 columns.
    expect(resolveLayout(l.tabs[0]!, 4, 60)[0]!.w).toBe(3);
  });

  test("places widgets missing from the saved layout in the first free spot", () => {
    const { layout: l } = parseLayoutFile(
      oneTab(
        [
          { id: "a", type: "timer" },
          { id: "n", type: "timer" },
        ],
        {
          12: [{ id: "a", x: 0, y: 0, w: 6, h: 12 }],
        },
      ),
    );
    expect(
      resolveLayout(l.tabs[0]!, 12, 200).find((p) => p.id === "n"),
    ).toMatchObject({ x: 6, y: 0 });
  });
});

describe("layoutReducer", () => {
  const { layout } = parseLayoutFile(structuredClone(PRESETS.default));

  test("removeWidget drops it from every layout and floats the rest up", () => {
    const next = layoutReducer(layout, {
      type: "removeWidget",
      widgetId: "w_timer",
    });
    expect(next.tabs[0]!.widgets.map((w) => w.id)).toEqual(["w_drafts"]);
    expect(next.tabs[0]!.layouts[12]).toEqual([
      { id: "w_drafts", x: 0, y: 0, w: 12, h: 20 },
    ]);
  });

  test("moveWidgetToTab puts it at the bottom of the other tab", () => {
    let next = layoutReducer(layout, {
      type: "addTab",
      tab: { id: "t_b", name: "B", widgets: [], layouts: {} },
    });
    next = layoutReducer(next, {
      type: "moveWidgetToTab",
      widgetId: "w_timer",
      tabId: "t_b",
    });
    expect(next.tabs[1]!.widgets.map((w) => w.id)).toEqual(["w_timer"]);
    expect(next.tabs[1]!.layouts[12]).toEqual([
      { id: "w_timer", x: 0, y: 0, w: 6, h: 12 },
    ]);
    expect(next.tabs[0]!.layouts[12]![0]!.y).toBe(0);
  });

  test("the last tab cannot be removed", () => {
    expect(layoutReducer(layout, { type: "removeTab", tabId: "t_main" })).toBe(
      layout,
    );
  });
});

test("serialize writes one placement per line and round-trips", () => {
  const { layout } = parseLayoutFile(structuredClone(PRESETS.default));
  const text = serialize(layout);
  expect(text).toContain(
    '{ "id": "w_timer", "x": 0, "y": 0, "w": 12, "h": 12 }',
  );
  expect(parseLayoutFile(JSON.parse(text)).layout).toEqual(layout);
});
