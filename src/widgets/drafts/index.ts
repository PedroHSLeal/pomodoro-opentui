import nodePath from "node:path";
import { CliError } from "../../models/error";
import type { RawSettings, WidgetDefinition } from "../types";
import { DraftsSettingsDialog } from "./DraftsSettingsDialog";
import { DraftsWidget, type DraftsSettings } from "./DraftsWidget";

function parseDraftsSettings(raw: RawSettings, path: string): DraftsSettings {
  const settings: DraftsSettings = {};
  if (raw.file !== undefined) {
    if (typeof raw.file !== "string") {
      throw new CliError(`${path}.file must be a string`);
    }
    if (/[\/]/.test(raw.file)) {
      throw new CliError(
        `${path}.file must be a bare filename, got "${raw.file}"`,
      );
    }
    settings.file = raw.file;
  }
  if (raw.folder !== undefined) {
    if (
      typeof raw.folder !== "string" ||
      !(raw.folder.startsWith("~") || nodePath.isAbsolute(raw.folder))
    ) {
      throw new CliError(
        `${path}.folder must be an absolute path or start with ~, got ${JSON.stringify(raw.folder)}`,
      );
    }
    settings.folder = raw.folder;
  }
  if (raw.showList !== undefined) {
    if (typeof raw.showList !== "boolean") {
      throw new CliError(`${path}.showList must be true or false`);
    }
    settings.showList = raw.showList;
  }
  return settings;
}

export const draftsWidget: WidgetDefinition<DraftsSettings> = {
  apiVersion: 1,
  type: "drafts",
  title: "Drafts",
  description: "Text editor with its own folder of drafts",
  defaultSettings: {},
  minW: 40,
  minH: 8,
  defaultW: 12,
  defaultH: 20,
  parseSettings: parseDraftsSettings,
  Component: DraftsWidget,
  Settings: DraftsSettingsDialog,
};
