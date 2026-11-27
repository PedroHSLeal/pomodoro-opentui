import type { WidgetDefinition } from "./types";
import { timerWidget } from "./timer";
import { draftsWidget } from "./drafts";

/**
 * Every widget type that can be placed in a layout: the built-ins plus the
 * third-party widgets loaded at start-up. The shell only reaches widgets
 * through this module.
 */
const definitions = new Map<string, WidgetDefinition>();

/** Types whose module was found but cannot be used, with the reason. */
const unavailable = new Map<string, string>();

export function registerWidget(definition: WidgetDefinition): void {
  definitions.set(definition.type, definition);
  unavailable.delete(definition.type);
}

export function markUnavailable(type: string, reason: string): void {
  if (!definitions.has(type)) unavailable.set(type, reason);
}

export function getWidget(type: string): WidgetDefinition | undefined {
  return definitions.get(type);
}

/** Why `type` cannot be shown (unknown type, unsupported apiVersion, ...). */
export function unavailableReason(type: string): string {
  return unavailable.get(type) ?? `no widget of type "${type}" is installed`;
}

export function listWidgets(): WidgetDefinition[] {
  return [...definitions.values()];
}

export const BUILT_IN_TYPES = ["timer", "drafts"];

registerWidget(timerWidget);
registerWidget(draftsWidget);
