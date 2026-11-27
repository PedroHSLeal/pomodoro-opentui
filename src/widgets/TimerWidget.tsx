import { useMemo } from "react";
import { useKeyboard } from "@opentui/react";
import { useCountdown } from "../hooks/useCountdown";
import { useWidgetBreakpoints } from "../hooks/useWidgetBreakpoints";
import { useIsActiveWidget } from "../context/focusContext";
import { Button } from "../components/Button";
import { Show } from "../components/Show";
import { play } from "../audio";
import { PALETTE } from "../color";
import type { TimerProps } from "../layout/types";

/**
 * Minimum outer size (border included) for each part of the timer.
 * title: 2 rows, time ("block" font): 6 rows x 37 cols, buttons: 1 row,
 * plus the inner padding, gaps and the frame border.
 */
const BREAKPOINTS = {
  noTitle: { h: 15 },
  noButtons: { h: 12 },
  smallFont: { w: 43, h: 10 },
};

type Props = {
  id: string;
  props: TimerProps;
};

export function TimerWidget({ id, props }: Props) {
  const { title } = props;
  // Stable reference: useCountdown rebuilds its callbacks when config changes.
  const config = useMemo(() => {
    const { title: _, ...rest } = props;
    return rest;
  }, [props]);
  const countdown = useCountdown(config);
  const isActive = useIsActiveWidget(id);
  const { noTitle, noButtons, smallFont } = useWidgetBreakpoints(BREAKPOINTS);

  const showTitle = title !== undefined && !noTitle;

  const toggle = () => {
    play("click");
    if (countdown.isRunning) countdown.pause();
    else countdown.play();
  };

  useKeyboard((key) => {
    if (isActive && key.name === "space") toggle();
  });

  return (
    <box
      backgroundColor={PALETTE.DARK_GRAY}
      padding={smallFont ? 0 : 1}
      flexDirection="column"
      justifyContent="center"
      alignItems="stretch"
      flexGrow={1}
      gap={1}
    >
      <Show when={showTitle}>
        <box justifyContent="center" alignItems="center" flexShrink={0}>
          <ascii-font text={title ?? ""} font="tiny" />
        </box>
      </Show>

      <box justifyContent="center" alignItems="center" flexShrink={0}>
        <ascii-font
          text={countdown.formattedTime}
          font={smallFont ? "tiny" : "block"}
        />
      </box>

      <Show when={!noButtons}>
        <box
          flexDirection="row"
          justifyContent="space-evenly"
          gap={1}
          flexShrink={0}
        >
          <Button
            content="Play"
            color={PALETTE.WHITE}
            backgroundColor={PALETTE.GRAY}
            hoverBackground={PALETTE.GREEN}
            flexGrow={1}
            justifyContent="center"
            onMouseDown={() => {
              play("click");
              countdown.play();
            }}
          />
          <Button
            content="Stop"
            color={PALETTE.WHITE}
            backgroundColor={PALETTE.GRAY}
            hoverBackground={PALETTE.RED}
            flexGrow={1}
            justifyContent="center"
            onMouseDown={() => {
              play("click");
              countdown.pause();
            }}
          />
          <Button
            content="Reset"
            color={PALETTE.WHITE}
            backgroundColor={PALETTE.GRAY}
            hoverBackground={PALETTE.BLUE}
            flexGrow={1}
            justifyContent="center"
            onMouseDown={() => {
              play("click");
              countdown.reset();
            }}
          />
        </box>
      </Show>
    </box>
  );
}
