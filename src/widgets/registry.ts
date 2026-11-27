import type { FunctionComponent } from "react";
import type { WidgetPropsMap, WidgetType } from "../layout/types";
import { TimerWidget } from "./TimerWidget";
import { DraftsWidget } from "./DraftsWidget";

export type WidgetDefinition<K extends WidgetType> = {
  component: FunctionComponent<{ id: string; props: WidgetPropsMap[K] }>;
  /** Topbar title until the widget sets its own (useWidgetTopbar). */
  title: string;
};

/**
 * Every widget that can be placed in a layout. To add one: create the
 * component, register it here, and add its props type/parser in
 * layout/types.ts and layout/parse.ts.
 */
export const WIDGETS: { [K in WidgetType]: WidgetDefinition<K> } = {
  timer: { component: TimerWidget, title: "Timer" },
  drafts: { component: DraftsWidget, title: "Drafts" },
};
