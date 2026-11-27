import { RGBA } from "@opentui/core";

/**
 * Design tokens (plan 02). Every colour in the app comes from here: no raw
 * colour values inside src/widgets/.
 *
 * White is the one primary colour. `danger` and `success` mark state only,
 * never decoration.
 */
export const TOKENS = {
  shell: {
    /** Behind widgets; shows through the 1-cell gaps between them. */
    background: RGBA.fromHex("#1E1F22"),
  },
  container: {
    topbar: RGBA.fromHex("#2F6FDB"),
    topbarFocused: RGBA.fromHex("#4A8BFF"),
    topbarText: RGBA.fromHex("#FFFFFF"),
    /** Widget body: the "gray". */
    body: RGBA.fromHex("#3A3C42"),
    /** Inset areas inside a body: editor, inputs. */
    surface: RGBA.fromHex("#2C2E33"),
  },
  primary: RGBA.fromHex("#FFFFFF"),
  onPrimary: RGBA.fromHex("#2C2E33"),
  text: {
    muted: RGBA.fromHex("#B5B8BF"),
    disabled: RGBA.fromHex("#7C7F86"),
  },
  danger: RGBA.fromHex("#E5484D"),
  success: RGBA.fromHex("#46A758"),
  dragIndicator: RGBA.fromHex("#FFFFFF"),
} as const;

/** Spacing unit is one cell. Body padding: 1 row / 2 columns. */
export const SPACING = {
  bodyX: 2,
  bodyY: 1,
  /** Between widgets, between controls, between sections. */
  gap: 1,
} as const;
