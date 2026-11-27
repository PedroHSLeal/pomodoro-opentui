/**
 * Example third-party widget: copy this file to ~/.config/weeggi/widgets/
 * and add it with Ctrl+N. It is also what CI loads in the compiled binary.
 *
 * Settings (layout.json): { "timeZone": "Europe/Lisbon", "hour12": false }
 */
import * as React from "react";
import { useEffect, useState } from "react";
import {
  TOKENS,
  useWidgetBreakpoints,
  useWidgetTopbar,
  type WidgetDefinition,
  type WidgetProps,
} from "weeggi";

/** Lets `weeggi --check-widgets` confirm this module got the host's React. */
export const hostReact = React;

type ClockSettings = { timeZone?: string; hour12?: boolean };

function Clock({ settings }: WidgetProps<ClockSettings>) {
  const [now, setNow] = useState(() => new Date());
  const { small } = useWidgetBreakpoints(SIZES);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useWidgetTopbar(settings.timeZone ? `Clock · ${settings.timeZone}` : "Clock");

  let time: string;
  try {
    time = now.toLocaleTimeString("en-GB", {
      hour12: settings.hour12 ?? false,
      timeZone: settings.timeZone,
    });
  } catch {
    time = "bad timeZone";
  }

  return (
    <box flexGrow={1} justifyContent="center" alignItems="center">
      {small ? (
        <text fg={TOKENS.primary} content={time} />
      ) : (
        <ascii-font text={time} font="tiny" color={TOKENS.primary} />
      )}
    </box>
  );
}

const SIZES = { small: { w: 30, h: 2 } };

const clock: WidgetDefinition<ClockSettings> = {
  apiVersion: 1,
  type: "clock",
  title: "Clock",
  description: "The current time, optionally in another time zone",
  defaultSettings: {},
  minW: 12,
  minH: 4,
  defaultW: 4,
  defaultH: 6,
  Component: Clock,
};

export default clock;
