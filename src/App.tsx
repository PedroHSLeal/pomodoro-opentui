import { Suspense, useMemo } from "react";
import { FocusProvider } from "./context/focusContext";
import { useConsoleOverlay } from "./hooks/useConsoleOverlay";
import { LayoutRenderer } from "./layout/LayoutRenderer";
import { collectWidgetIds, type LayoutNode } from "./layout/types";
import { TOKENS } from "./ui/tokens";

type Props = {
  layout: LayoutNode;
};

export function App({ layout }: Props) {
  const widgetIds = useMemo(() => collectWidgetIds(layout), [layout]);

  useConsoleOverlay();

  return (
    <Suspense>
      <FocusProvider widgetIds={widgetIds}>
        <box
          backgroundColor={TOKENS.shell.background}
          flexDirection="column"
          alignItems="stretch"
          flexGrow={1}
          padding={1}
        >
          <LayoutRenderer node={layout} />
        </box>
      </FocusProvider>
    </Suspense>
  );
}
