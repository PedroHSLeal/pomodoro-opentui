import type { PomodoroConfig } from "../models/countdown";

/** Fixed number of terminal cells, or a percentage of the parent ("40%"). */
export type LayoutSize = number | `${number}%`;

export type SplitDirection = "row" | "column";

export type TimerProps = PomodoroConfig & {
  title?: string;
};

export type DraftsProps = {
  /** Draft opened when the widget starts. */
  file?: string;
};

export type WidgetPropsMap = {
  timer: TimerProps;
  drafts: DraftsProps;
};

export type WidgetType = keyof WidgetPropsMap;

type BaseNode = {
  id: string;
  size?: LayoutSize;
};

export type SplitNode = BaseNode & {
  split: SplitDirection;
  children: LayoutNode[];
};

export type WidgetNode = {
  [K in WidgetType]: BaseNode & { widget: K; props: WidgetPropsMap[K] };
}[WidgetType];

export type LayoutNode = SplitNode | WidgetNode;

export function isSplitNode(node: LayoutNode): node is SplitNode {
  return "split" in node;
}

/** First widget of the given type, in tree order. */
export function findWidget<K extends WidgetType>(
  node: LayoutNode,
  type: K,
): Extract<WidgetNode, { widget: K }> | undefined {
  if (!isSplitNode(node)) {
    return node.widget === type
      ? (node as Extract<WidgetNode, { widget: K }>)
      : undefined;
  }
  for (const child of node.children) {
    const found = findWidget(child, type);
    if (found) return found;
  }
  return undefined;
}

/** Widget ids in tree order (used to cycle focus). */
export function collectWidgetIds(node: LayoutNode): string[] {
  return isSplitNode(node)
    ? node.children.flatMap(collectWidgetIds)
    : [node.id];
}
