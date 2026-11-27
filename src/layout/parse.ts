import type { PomodoroConfig } from "../models/countdown";
import { CliError } from "../models/error";
import type {
  DraftsProps,
  LayoutNode,
  LayoutSize,
  TimerProps,
  WidgetType,
} from "./types";

type RawObject = Record<string, unknown>;

const TIMER_NUMBER_PROPS = [
  "pomodoro",
  "shortBreak",
  "longBreak",
  "longBreakInterval",
] as const satisfies readonly (keyof PomodoroConfig)[];

const PROP_PARSERS: {
  [K in WidgetType]: (
    raw: RawObject,
    path: string,
    defaults: PomodoroConfig,
  ) => TimerProps | DraftsProps;
} = {
  timer: parseTimerProps,
  drafts: parseDraftsProps,
};

const WIDGET_TYPES = Object.keys(PROP_PARSERS) as WidgetType[];

/**
 * Validates a raw (JSON) layout tree and turns it into a `LayoutNode`.
 * Throws a `CliError` pointing at the offending field on invalid input.
 */
export function parseLayout(
  raw: unknown,
  defaults: PomodoroConfig,
): LayoutNode {
  const ids = new Set<string>();
  return parseNode(raw, "$", "0", defaults, ids);
}

/** Throws if any value of `config` is not a positive integer. */
export function validatePomodoro(config: PomodoroConfig, path = "$"): void {
  for (const [prop, value] of Object.entries(config)) {
    if (!Number.isInteger(value) || value <= 0) {
      throw new CliError(
        `${path}.${prop} must be a positive integer, got ${value}`,
      );
    }
  }
}

function parseNode(
  raw: unknown,
  path: string,
  autoId: string,
  defaults: PomodoroConfig,
  ids: Set<string>,
): LayoutNode {
  if (!isObject(raw)) {
    throw new CliError(`${path} must be an object`);
  }

  const id = parseId(raw.id, path, autoId, ids);
  const size = parseSize(raw.size, `${path}.size`);

  if ("split" in raw) {
    if (raw.split !== "row" && raw.split !== "column") {
      throw new CliError(
        `${path}.split must be "row" or "column", got ${JSON.stringify(raw.split)}`,
      );
    }
    if (!Array.isArray(raw.children) || raw.children.length === 0) {
      throw new CliError(`${path}.children must be a non-empty array`);
    }

    const children = raw.children.map((child, i) =>
      parseNode(
        child,
        `${path}.children[${i}]`,
        `${autoId}.${i}`,
        defaults,
        ids,
      ),
    );

    return { id, size, split: raw.split, children };
  }

  if ("widget" in raw) {
    const widget = raw.widget as WidgetType;
    if (!WIDGET_TYPES.includes(widget)) {
      throw new CliError(
        `${path}.widget must be one of ${WIDGET_TYPES.join(", ")}, got ${JSON.stringify(raw.widget)}`,
      );
    }

    const rawProps = raw.props ?? {};
    if (!isObject(rawProps)) {
      throw new CliError(`${path}.props must be an object`);
    }

    const props = PROP_PARSERS[widget](rawProps, `${path}.props`, defaults);
    return { id, size, widget, props } as LayoutNode;
  }

  throw new CliError(`${path} must have either a "split" or a "widget" field`);
}

function parseTimerProps(
  raw: RawObject,
  path: string,
  defaults: PomodoroConfig,
): TimerProps {
  const config = { ...defaults };

  for (const key of TIMER_NUMBER_PROPS) {
    if (raw[key] !== undefined) config[key] = raw[key] as number;
  }
  validatePomodoro(config, path);

  return { ...config, title: optionalString(raw.title, `${path}.title`) };
}

function parseDraftsProps(raw: RawObject, path: string): DraftsProps {
  const file = optionalString(raw.file, `${path}.file`);
  if (file !== undefined && /[\\/]/.test(file)) {
    throw new CliError(`${path}.file must be a bare filename, got "${file}"`);
  }
  return { file };
}

function parseId(
  raw: unknown,
  path: string,
  autoId: string,
  ids: Set<string>,
): string {
  const id = optionalString(raw, `${path}.id`) ?? autoId;
  // Ids name per-widget data folders, so they must be safe as a folder name.
  if (!/^[\w-]+(\.[\w-]+)*$/.test(id)) {
    throw new CliError(
      `${path}.id may only contain letters, digits, "_", "-" and inner dots, got "${id}"`,
    );
  }
  if (ids.has(id)) {
    throw new CliError(`${path}.id "${id}" is used by more than one node`);
  }
  ids.add(id);
  return id;
}

function parseSize(raw: unknown, path: string): LayoutSize | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw === "number" && Number.isInteger(raw) && raw > 0) return raw;
  if (typeof raw === "string" && /^\d+(\.\d+)?%$/.test(raw)) {
    return raw as LayoutSize;
  }
  throw new CliError(
    `${path} must be a positive integer or a percentage like "40%", got ${JSON.stringify(raw)}`,
  );
}

function optionalString(raw: unknown, path: string): string | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") {
    throw new CliError(`${path} must be a string`);
  }
  return raw;
}

function isObject(value: unknown): value is RawObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
