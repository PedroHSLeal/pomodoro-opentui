import { Suspense } from "react";
import { useConsoleOverlay } from "./hooks/useConsoleOverlay";
import { Shell } from "./shell/Shell";
import { LayoutProvider } from "./shell/layout/store";
import type { LoadedLayout } from "./shell/layout/layoutService";

type Props = {
  loaded: Pick<LoadedLayout, "layout" | "savePath" | "changed">;
};

export function App({ loaded }: Props) {
  useConsoleOverlay();

  return (
    <Suspense>
      <LayoutProvider
        initial={loaded.layout}
        savePath={loaded.savePath}
        saveNow={loaded.changed}
      >
        <Shell />
      </LayoutProvider>
    </Suspense>
  );
}
