import { CliRenderer, ConsolePosition, createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";
import { loadAllSounds } from "./audio";
import { args } from "./cli-input-output";

import { App } from "./App";
import { CliError } from "./models/error";

let renderer: CliRenderer;

try {
  const { layout, notices } = await args();

  // Printed before the renderer takes over the screen, so they stay visible
  // in the terminal after weeggi exits.
  for (const notice of notices) console.error(`weeggi: ${notice}`);

  renderer = await createCliRenderer({
    exitOnCtrlC: true,
    consoleOptions: {
      position: ConsolePosition.BOTTOM,
      sizePercent: 50,
    },
    onDestroy() {
      root.unmount();
      renderer.destroy();
      process.exit();
    },
  });

  loadAllSounds();

  const root = createRoot(renderer);
  root.render(<App layout={layout} />);
} catch (error) {
  if (error instanceof CliError) {
    console.error(error.message);
  }
}
