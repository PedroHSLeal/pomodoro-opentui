import fs from "node:fs/promises";
import path from "node:path";

import {
  APP_FOLDER_PATH,
  DRAFTS_WIDGETS_PATH,
  LEGACY_DRAFTS_PATH,
  widgetFolderPath,
} from "./app-configs";
import { CliError } from "../models/error";

/** File I/O for the drafts of one drafts widget, stored in its own folder. */
export function draftService(widgetId: string) {
  const folder = widgetFolderPath("drafts", widgetId);

  async function getDraftsFiles() {
    const list: string[] = [];

    await fs.mkdir(folder, { recursive: true });

    for await (const element of fs.glob("*", { cwd: folder })) {
      if (element.includes(".")) list.push(element);
    }

    return list;
  }

  async function writeDraft(fileName: string, content: string) {
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, fileName), content, {
      encoding: "utf8",
    });
  }

  async function readDraft(fileName: string) {
    return await fs.readFile(path.join(folder, fileName), { encoding: "utf8" });
  }

  async function deleteDraft(fileName: string) {
    await fs.rm(path.join(folder, fileName));
  }

  return { getDraftsFiles, writeDraft, readDraft, deleteDraft };
}

const SAFE_NAME = /^(?!\.{1,2}$)[\w.\- ]+$/;

/**
 * `weeggi -e <file>` or `weeggi -e <widgetId>/<file>`: copies a draft into
 * `destination`. A bare name is searched in every drafts widget's folder (and
 * the not-yet-migrated legacy folder); an ambiguous name is an error that
 * lists the qualified names to use instead.
 */
export async function exportDraft(query: string, destination: string) {
  const parts = query.split(/[\\/]/);
  if (parts.length > 2 || !parts.every((p) => SAFE_NAME.test(p))) {
    throw new CliError(
      `invalid draft '${query}': use <file> or <widget id>/<file>`,
    );
  }

  const fileName = parts.at(-1)!;
  const widgetId = parts.length === 2 ? parts[0] : undefined;

  const candidates = widgetId
    ? [{ label: widgetId, folder: widgetFolderPath("drafts", widgetId) }]
    : await draftFolders();

  const matches = [];
  for (const candidate of candidates) {
    if (await fs.exists(path.join(candidate.folder, fileName))) {
      matches.push(candidate);
    }
  }

  if (matches.length === 0) {
    throw new CliError(`the draft '${query}' does not exist`);
  }
  if (matches.length > 1) {
    const tabs = await widgetTabNames();
    const found = matches
      .map((m) =>
        tabs.has(m.label) ? `${m.label} (${tabs.get(m.label)} tab)` : m.label,
      )
      .join(", ");
    throw new CliError(
      `the draft '${fileName}' exists in more than one drafts widget (${found}); use -e ${matches[0]!.label}/${fileName}`,
    );
  }

  await fs.copyFile(
    path.join(matches[0]!.folder, fileName),
    path.join(destination, fileName),
  );
}

/**
 * Widget id → tab name, read from layout.json without validating it (only
 * used to make the ambiguity message friendlier).
 */
async function widgetTabNames(): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  try {
    const layout = JSON.parse(
      await fs.readFile(path.join(APP_FOLDER_PATH, "layout.json"), "utf-8"),
    );
    for (const tab of layout.tabs ?? []) {
      for (const widget of tab.widgets ?? []) {
        if (typeof widget.id === "string" && typeof tab.name === "string") {
          names.set(widget.id, tab.name);
        }
      }
    }
  } catch {
    // No or unreadable layout: plain ids.
  }
  return names;
}

async function draftFolders() {
  const folders: { label: string; folder: string }[] = [];

  if (await fs.exists(DRAFTS_WIDGETS_PATH)) {
    const entries = await fs.readdir(DRAFTS_WIDGETS_PATH, {
      withFileTypes: true,
    });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        folders.push({
          label: entry.name,
          folder: path.join(DRAFTS_WIDGETS_PATH, entry.name),
        });
      }
    }
  }

  if (await fs.exists(LEGACY_DRAFTS_PATH)) {
    // Listed last so the ambiguity hint always suggests a real widget id.
    folders.push({ label: "old drafts folder", folder: LEGACY_DRAFTS_PATH });
  }

  return folders;
}
