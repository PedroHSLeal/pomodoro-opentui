import type { Columns } from "../grid/breakpoints";
import type { Placement } from "../grid/engine";
import type { RawSettings } from "../../widgets/types";

export const LAYOUT_VERSION = 1;

/** One widget on a tab. Its id names its data folder and never changes. */
export type WidgetInstance = {
  id: string;
  type: string;
  settings: RawSettings;
  /** Collapsed to its topbar. */
  collapsed?: boolean;
};

export type Tab = {
  id: string;
  name: string;
  widgets: WidgetInstance[];
  /**
   * Saved arrangement per column count. A breakpoint without one is derived
   * from the nearest wider saved one (see resolve.ts).
   */
  layouts: Partial<Record<Columns, Placement[]>>;
};

/** The content of layout.json. */
export type LayoutFile = {
  version: typeof LAYOUT_VERSION;
  activeTab: string;
  tabs: Tab[];
};
