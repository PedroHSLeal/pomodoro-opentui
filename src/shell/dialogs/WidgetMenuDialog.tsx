import type { ReactNode } from "react";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { useShellModal } from "../../ui/modalHost";
import { SPACING, TOKENS } from "../../ui/tokens";
import { getWidget } from "../../widgets/registry";
import { findWidget, useArrange } from "../arrange";
import { useLayout } from "../layout/store";

/**
 * The ◫ layout menu of a widget (arrange mode): resize and move without the mouse (for terminals
 * that do not send Ctrl+Shift+arrows), move to another tab, remove.
 * Reads live state, so the size shown follows every button press.
 */
export function WidgetMenuDialog({
  widgetId,
  onRemove,
}: {
  widgetId: string;
  onRemove?: (widgetId: string) => void;
}) {
  const { layout, dispatch } = useLayout();
  const { geometry, moveWidget, resizeWidget } = useArrange();
  const modal = useShellModal();

  const found = findWidget(layout, widgetId);
  if (!found) return null;
  const { tab, widget } = found;

  const placement = geometry.placements[tab.id]?.find((p) => p.id === widgetId);
  const title = getWidget(widget.type)?.title ?? widget.type;
  const otherTabs = layout.tabs.filter((t) => t.id !== tab.id);

  return (
    <Modal title={`${title} widget`}>
      {placement && (
        <text
          fg={TOKENS.text.muted}
          content={`${placement.w} of ${geometry.columns} columns × ${placement.h} rows`}
        />
      )}

      <Row label="Size">
        <Button
          label="Narrower"
          onPress={() => resizeWidget(widgetId, "left")}
        />
        <Button label="Wider" onPress={() => resizeWidget(widgetId, "right")} />
        <Button label="Shorter" onPress={() => resizeWidget(widgetId, "up")} />
        <Button label="Taller" onPress={() => resizeWidget(widgetId, "down")} />
      </Row>

      <Row label="Move">
        <Button label="←" onPress={() => moveWidget(widgetId, "left")} />
        <Button label="→" onPress={() => moveWidget(widgetId, "right")} />
        <Button label="↑" onPress={() => moveWidget(widgetId, "up")} />
        <Button label="↓" onPress={() => moveWidget(widgetId, "down")} />
      </Row>

      {otherTabs.length > 0 && (
        <Row label="To tab">
          {otherTabs.map((t) => (
            <Button
              key={t.id}
              label={t.name}
              onPress={() => {
                dispatch({ type: "moveWidgetToTab", widgetId, tabId: t.id });
                modal.close();
              }}
            />
          ))}
        </Row>
      )}

      <box flexDirection="row" gap={SPACING.gap} justifyContent="flex-end">
        {onRemove && (
          <Button
            label="Remove"
            variant="danger"
            onPress={() => onRemove(widgetId)}
          />
        )}
        <Button label="Done" variant="primary" onPress={modal.close} />
      </box>
    </Modal>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <box flexDirection="row" flexWrap="wrap" gap={SPACING.gap}>
      <text width={7} flexShrink={0} fg={TOKENS.text.muted} content={label} />
      {children}
    </box>
  );
}
