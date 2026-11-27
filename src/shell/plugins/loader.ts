import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { plugin } from "bun";
import * as React from "react";
import * as JsxRuntime from "react/jsx-runtime";
import * as JsxDevRuntime from "react/jsx-dev-runtime";
import * as OpenTuiCore from "@opentui/core";
import * as OpenTuiReact from "@opentui/react";

import * as sdk from "../../sdk";
import { APP_FOLDER_PATH } from "../../services/app-configs";
import {
  BUILT_IN_TYPES,
  getWidget,
  markUnavailable,
  registerWidget,
} from "../../widgets/registry";
import type { WidgetDefinition } from "../../widgets/types";

/** Third-party widgets are dropped here (plan 01, "Third-party widgets"). */
export const THIRD_PARTY_PATH = path.join(APP_FOLDER_PATH, "widgets");

const EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".mjs"];
const TYPE_PATTERN = /^[a-z][a-z0-9-]*$/;

export type LoadReport = {
  loaded: { type: string; file: string; sharesHostReact?: boolean }[];
  failed: { file: string; reason: string }[];
};

/**
 * Host modules a widget can import. Mapped by name with `build.module`, so
 * the JSX runtime import that Bun adds itself when it compiles a `.tsx`
 * widget also gets the host's React (a widget with its own React copy would
 * break hooks). OpenTUI's runtime-plugin installer only rewrites imports
 * written in the source, which misses that one.
 */
const HOST_MODULES: Record<string, Record<string, unknown>> = {
  react: React,
  "react/jsx-runtime": JsxRuntime,
  "react/jsx-dev-runtime": JsxDevRuntime,
  "@opentui/core": OpenTuiCore,
  "@opentui/react": OpenTuiReact,
  "@opentui/react/jsx-runtime": JsxRuntime,
  "@opentui/react/jsx-dev-runtime": JsxDevRuntime,
  weeggi: sdk,
};

let installed = false;

function installRuntimeModules() {
  if (installed) return;
  installed = true;
  plugin({
    name: "weeggi-host-modules",
    setup(build) {
      for (const [specifier, exports] of Object.entries(HOST_MODULES)) {
        build.module(specifier, () => ({
          exports: { ...exports },
          loader: "object",
        }));
      }
    },
  });
}

/**
 * The widget modules in the folder: files with a script extension, and
 * folders with an `index.*` file. Other folders (the per-instance data
 * folders, `widgets/<type>/<id>/`) are skipped.
 */
async function findModules(folder: string): Promise<string[]> {
  if (!(await fs.exists(folder))) return [];

  const modules: string[] = [];
  const entries = await fs.readdir(folder, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(folder, entry.name);
    if (entry.isFile() && EXTENSIONS.includes(path.extname(entry.name))) {
      modules.push(full);
    } else if (entry.isDirectory()) {
      for (const ext of EXTENSIONS) {
        const index = path.join(full, `index${ext}`);
        if (await fs.exists(index)) {
          modules.push(index);
          break;
        }
      }
    }
  }
  return modules;
}

/**
 * Loads every third-party widget in `folder` into the registry. A module
 * that fails is reported, never fatal: its widgets show as "not available".
 * Runs before layout.json is parsed, so their settings can be validated.
 */
export async function loadThirdPartyWidgets(
  folder = THIRD_PARTY_PATH,
): Promise<LoadReport> {
  const report: LoadReport = { loaded: [], failed: [] };
  const files = await findModules(folder);
  if (files.length === 0) return report;

  installRuntimeModules();

  for (const file of files) {
    const name = path.relative(folder, file);
    try {
      const mod = await import(pathToFileURL(file).href);
      const definition = await definitionFrom(mod);
      const problem = validate(definition);
      if (problem) {
        if (definition && typeof definition.type === "string") {
          markUnavailable(definition.type, `${name}: ${problem}`);
        }
        report.failed.push({ file: name, reason: problem });
        continue;
      }

      registerWidget(withDefaults(definition));
      report.loaded.push({
        type: definition.type,
        file: name,
        // An optional `hostReact` export lets a check confirm the module got
        // the host's React (see --check-widgets).
        ...(mod.hostReact
          ? { sharesHostReact: mod.hostReact.useState === React.useState }
          : {}),
      });
    } catch (error) {
      report.failed.push({
        file: name,
        reason: (error as Error).message || String(error),
      });
    }
  }

  return report;
}

/** `export default definition`, `export const widget`, or a factory `(sdk) => definition`. */
async function definitionFrom(mod: Record<string, unknown>): Promise<any> {
  const exported = mod.default ?? mod.widget;
  if (typeof exported === "function") {
    return await (exported as (s: typeof sdk) => unknown)(sdk);
  }
  return exported;
}

function validate(d: any): string | null {
  if (!d || typeof d !== "object") {
    return "does not export a widget definition (export default { apiVersion: 1, type, ... })";
  }
  if (typeof d.type !== "string" || !TYPE_PATTERN.test(d.type)) {
    return `"type" must be lowercase letters, digits and "-", got ${JSON.stringify(d.type)}`;
  }
  if (d.apiVersion !== sdk.API_VERSION) {
    return `needs widget API ${JSON.stringify(d.apiVersion)}; this weeggi supports ${sdk.API_VERSION}`;
  }
  if (BUILT_IN_TYPES.includes(d.type))
    return `"${d.type}" is a built-in widget type`;
  if (getWidget(d.type))
    return `the type "${d.type}" is already loaded from another file`;
  if (typeof d.title !== "string" || d.title === "")
    return `"title" must be a non-empty string`;
  if (typeof d.Component !== "function")
    return `"Component" must be a React component`;
  for (const key of ["minW", "minH", "defaultW", "defaultH"]) {
    const v = d[key];
    if (v !== undefined && (!Number.isInteger(v) || v < 1)) {
      return `"${key}" must be a positive integer`;
    }
  }
  if (d.parseSettings !== undefined && typeof d.parseSettings !== "function") {
    return `"parseSettings" must be a function`;
  }
  return null;
}

/** Fills optional fields; settings are shallow-merged over the defaults. */
function withDefaults(d: any): WidgetDefinition {
  const defaultSettings = d.defaultSettings ?? {};
  return {
    minW: 20,
    minH: 4,
    defaultW: 4,
    defaultH: 8,
    allowMultiple: true,
    ...d,
    defaultSettings,
    parseSettings:
      d.parseSettings ??
      ((raw: Record<string, unknown>) => ({ ...defaultSettings, ...raw })),
  };
}
