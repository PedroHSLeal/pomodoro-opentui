import { Suspense, useMemo } from "react";
import { DraftsProvider } from "./context/draftsContext";
import { FocusProvider } from "./context/focusContext";
import { useConsoleOverlay } from "./hooks/useConsoleOverlay";
import { LayoutRenderer } from "./layout/LayoutRenderer";
import { collectWidgetIds, type LayoutNode } from "./layout/types";
import { PALETTE } from "./color";

type Props = {
  layout: LayoutNode;
};

export function App({ layout }: Props) {
  const widgetIds = useMemo(() => collectWidgetIds(layout), [layout]);

  useConsoleOverlay();

  return (
    <Suspense>
      <DraftsProvider>
        <FocusProvider widgetIds={widgetIds}>
          <box
            backgroundColor={PALETTE.BLACK}
            flexDirection="column"
            alignItems="stretch"
            flexGrow={1}
            padding={1}
          >
            <LayoutRenderer node={layout} />
          </box>
        </FocusProvider>
      </DraftsProvider>
    </Suspense>
  );
}
