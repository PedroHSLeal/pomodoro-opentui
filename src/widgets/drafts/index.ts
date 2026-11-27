import { CliError } from "../../models/error";
import type { RawSettings, WidgetDefinition } from "../types";
import { DraftsWidget, type DraftsSettings } from "./DraftsWidget";

function parseDraftsSettings(raw: RawSettings, path: string): DraftsSettings {
  if (raw.file === undefined) return {};
  if (typeof raw.file !== "string") {
    throw new CliError(`${path}.file must be a string`);
  }
  if (/[\/]/.test(raw.file)) {
    throw new CliError(
      `${path}.file must be a bare filename, got "${raw.file}"`,
    );
  }
  return { file: raw.file };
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
};
