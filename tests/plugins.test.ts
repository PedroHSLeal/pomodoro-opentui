import { afterAll, expect, test } from "bun:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { loadThirdPartyWidgets } from "../src/shell/plugins/loader";
import { getWidget, unavailableReason } from "../src/widgets/registry";
import { parseLayoutFile } from "../src/shell/layout/parse";

const folder = await fs.mkdtemp(path.join(os.tmpdir(), "weeggi-widgets-"));
afterAll(() => fs.rm(folder, { recursive: true, force: true }));

test("loads widgets from the folder and reports the broken ones", async () => {
  await fs.copyFile(
    "examples/widgets/clock.tsx",
    path.join(folder, "clock.tsx"),
  );
  await fs.writeFile(
    path.join(folder, "future.ts"),
    'export default { apiVersion: 2, type: "future", title: "F", Component: () => null };',
  );
  await fs.writeFile(path.join(folder, "notawidget.js"), "export default 42;");
  await fs.writeFile(
    path.join(folder, "builtin.js"),
    'export default { apiVersion: 1, type: "timer", title: "T", Component: () => null };',
  );
  // A factory folder widget.
  await fs.mkdir(path.join(folder, "hello"));
  await fs.writeFile(
    path.join(folder, "hello", "index.js"),
    'export default (sdk) => ({ apiVersion: sdk.API_VERSION, type: "hello", title: "Hello", Component: () => null });',
  );
  // A per-instance data folder (no index file): skipped.
  await fs.mkdir(path.join(folder, "drafts", "w_x"), { recursive: true });

  const report = await loadThirdPartyWidgets(folder);

  expect(report.loaded.map((w) => w.type).sort()).toEqual(["clock", "hello"]);
  expect(report.loaded.find((w) => w.type === "clock")!.sharesHostReact).toBe(
    true,
  );
  expect(report.failed.map((f) => f.file).sort()).toEqual([
    "builtin.js",
    "future.ts",
    "notawidget.js",
  ]);

  expect(getWidget("clock")?.minW).toBe(12);
  // Defaults filled in for the factory widget.
  expect(getWidget("hello")).toMatchObject({
    minW: 20,
    defaultH: 8,
    defaultSettings: {},
  });
  expect(unavailableReason("future")).toContain("needs widget API 2");
});

test("third-party settings are merged over the defaults", () => {
  const { layout } = parseLayoutFile({
    version: 1,
    tabs: [
      {
        id: "t",
        name: "T",
        widgets: [{ id: "c", type: "clock", settings: { timeZone: "UTC" } }],
      },
    ],
  });
  expect(layout.tabs[0]!.widgets[0]!.settings).toEqual({ timeZone: "UTC" });
});
