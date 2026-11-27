import { createElement, type FunctionComponent } from "react";
import { WidgetContainer } from "../ui/WidgetContainer";
import { SPACING } from "../ui/tokens";
import { WIDGETS } from "../widgets/registry";
import {
  isSplitNode,
  type LayoutNode,
  type LayoutSize,
  type SplitDirection,
  type WidgetNode,
} from "./types";

type Props = {
  node: LayoutNode;
  /** Direction of the parent split; decides whether `size` is a width or a height. */
  parentDirection?: SplitDirection;
};

export function LayoutRenderer({ node, parentDirection = "column" }: Props) {
  const sizing = sizeProps(node.size, parentDirection);

  if (isSplitNode(node)) {
    return (
      <box
        flexDirection={node.split}
        alignItems="stretch"
        // Borderless widgets are separated by the shell background (plan 02).
        gap={SPACING.gap}
        {...sizing}
      >
        {node.children.map((child) => (
          <LayoutRenderer
            key={child.id}
            node={child}
            parentDirection={node.split}
          />
        ))}
      </box>
    );
  }

  return (
    <box flexDirection="column" alignItems="stretch" {...sizing}>
      <WidgetSlot node={node} />
    </box>
  );
}

function WidgetSlot({ node }: { node: WidgetNode }) {
  const { component, title } = WIDGETS[node.widget];
  // The registry is keyed by widget type, so props always match the component.
  const widget = component as FunctionComponent<{ id: string; props: unknown }>;

  return (
    <WidgetContainer id={node.id} defaultTitle={title}>
      {createElement(widget, { id: node.id, props: node.props })}
    </WidgetContainer>
  );
}

/**
 * A node with a size gets it on the main axis of its parent; a node without
 * one shares the remaining space with its siblings. Every node may shrink, so
 * small terminals squeeze fixed-size widgets instead of overflowing.
 */
function sizeProps(size: LayoutSize | undefined, direction: SplitDirection) {
  const axis = direction === "row" ? "width" : "height";

  if (size === undefined) {
    return { flexGrow: 1, flexShrink: 1, flexBasis: 0 };
  }

  return { [axis]: size, flexGrow: 0, flexShrink: 1 };
}
