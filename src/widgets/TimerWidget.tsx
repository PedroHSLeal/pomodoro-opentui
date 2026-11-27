import { useMemo } from "react";
import { useKeyboard } from "@opentui/react";
import { TimerStage, useCountdown } from "../hooks/useCountdown";
import { useWidgetBreakpoints } from "../hooks/useWidgetBreakpoints";
import { useIsActiveWidget } from "../context/focusContext";
import { Button } from "../ui/Button";
import { Show } from "../ui/Show";
import { useWidgetTopbar } from "../ui/WidgetContainer";
import { SPACING, TOKENS } from "../ui/tokens";
import { play } from "../audio";
import type { TimerProps } from "../layout/types";

/**
 * Minimum content size (inside the body padding) for each part of the timer:
 * time in the "block" font = 6 rows x 37 cols, + 1 gap + 1 row of buttons.
 * With the topbar and body padding, a full timer needs 11 rows.
 */
const BREAKPOINTS = {
  noButtons: { h: 8 },
  smallFont: { w: 37, h: 6 },
};

const STAGE_LABEL: Record<TimerStage, string> = {
  [TimerStage.POMODORO]: "Focus",
  [TimerStage.SHORT_BREAK]: "Short break",
  [TimerStage.LONG_BREAK]: "Long break",
};

type Props = {
  id: string;
  props: TimerProps;
};

export function TimerWidget({ id, props }: Props) {
  // Stable reference: useCountdown rebuilds its callbacks when config changes.
  const config = useMemo(() => {
    const { title: _, ...rest } = props;
    return rest;
  }, [props]);
  const countdown = useCountdown(config);
  const isActive = useIsActiveWidget(id);
  const { noButtons, smallFont } = useWidgetBreakpoints(BREAKPOINTS);

  // The topbar says which timer this is and what it is doing.
  useWidgetTopbar(
    `${props.title ?? "Timer"} · ${STAGE_LABEL[countdown.stage]}${countdown.isRunning ? "" : " (paused)"}`,
  );

  const press = (action: () => void) => () => {
    play("click");
    action();
  };

  useKeyboard((key) => {
    if (!isActive || key.name !== "space") return;
    press(countdown.isRunning ? countdown.pause : countdown.play)();
  });

  return (
    <box
      flexDirection="column"
      justifyContent="center"
      alignItems="stretch"
      flexGrow={1}
      gap={SPACING.gap}
    >
      <box justifyContent="center" alignItems="center" flexShrink={0}>
        <ascii-font
          text={countdown.formattedTime}
          font={smallFont ? "tiny" : "block"}
          color={countdown.isRunning ? TOKENS.primary : TOKENS.text.muted}
        />
      </box>

      <Show when={!noButtons}>
        <box flexDirection="row" gap={SPACING.gap} flexShrink={0}>
          <Button
            label="Play"
            variant="primary"
            grow
            disabled={countdown.isRunning}
            onPress={press(countdown.play)}
          />
          <Button
            label="Stop"
            grow
            disabled={!countdown.isRunning}
            onPress={press(countdown.pause)}
          />
          <Button label="Reset" grow onPress={press(countdown.reset)} />
        </box>
      </Show>
    </box>
  );
}
