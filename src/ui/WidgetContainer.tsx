import {
  Component,
  createContext,
  Suspense,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { TextAttributes, type BoxRenderable } from "@opentui/core";
import { useFocus } from "../context/focusContext";
import { Button } from "./Button";
import { SPACING, TOKENS } from "./tokens";

/** A one-character icon in the widget topbar. */
export type WidgetAction = {
  icon: string;
  /** What the icon does; used as a fallback label and for tests. */
  label: string;
  onPress: () => void;
};

export type WidgetSize = { width: number; height: number };

type Topbar = {
  setTitle: (title: string | undefined) => void;
  setActions: (actions: WidgetAction[]) => void;
};

const WidgetSizeContext = createContext<WidgetSize | null>(null);
const TopbarContext = createContext<Topbar | null>(null);

/** Plan 02: at most 4 widget actions, `×` (later) always last. */
const MAX_ACTIONS = 4;
const GRIP = "⠿";
const FOCUS_MARKER = "●";

type Props = {
  id: string;
  /** Shown until the widget sets its own title. */
  defaultTitle: string;
  /** Start collapsed to the topbar (persisted per widget from phase 3). */
  defaultCollapsed?: boolean;
  children: ReactNode;
};

/**
 * The container every widget is rendered in (plan 02): a 1-row blue topbar
 * (grip, focus marker, title, actions) above a gray, borderless body. Catches
 * widget errors and shows a loading state while the widget suspends.
 *
 * The body is measured so the widget can adapt to its space; `useWidgetSize`
 * returns the content area (body minus its padding).
 */
export function WidgetContainer({
  id,
  defaultTitle,
  defaultCollapsed = false,
  children,
}: Props) {
  const { activeWidgetId, setActiveWidget } = useFocus();
  const focused = activeWidgetId === id;

  const [title, setTitle] = useState<string | undefined>();
  const [actions, setActions] = useState<WidgetAction[]>([]);
  const [hovered, setHovered] = useState(false);
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [failed, setFailed] = useState<Error | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [width, setWidth] = useState(0);
  const [size, setSize] = useState<WidgetSize>({ width: 0, height: 0 });

  const outerRef = useRef<BoxRenderable>(null);
  const bodyRef = useRef<BoxRenderable>(null);

  const topbar = useMemo<Topbar>(() => ({ setTitle, setActions }), []);

  const measureBody = (box: BoxRenderable) => {
    const next = {
      width: Math.max(0, box.width - 2 * SPACING.bodyX),
      height: Math.max(0, box.height - 2 * SPACING.bodyY),
    };
    setSize((prev) =>
      prev.width === next.width && prev.height === next.height ? prev : next,
    );
  };

  useLayoutEffect(() => {
    if (outerRef.current) setWidth(outerRef.current.width);
    if (bodyRef.current) measureBody(bodyRef.current);
  }, []);

  const allActions: WidgetAction[] = [
    ...actions.slice(0, MAX_ACTIONS),
    collapsed
      ? { icon: "▸", label: "expand", onPress: () => setCollapsed(false) }
      : { icon: "▾", label: "collapse", onPress: () => setCollapsed(true) },
  ];

  const barColor = failed
    ? TOKENS.danger
    : focused || hovered
      ? TOKENS.container.topbarFocused
      : TOKENS.container.topbar;

  return (
    <box
      ref={outerRef}
      flexDirection="column"
      flexGrow={1}
      flexShrink={1}
      overflow="hidden"
      onSizeChange={function (this: BoxRenderable) {
        setWidth(this.width);
      }}
      onMouseDown={() => setActiveWidget(id)}
    >
      <box
        height={1}
        flexShrink={0}
        flexDirection="row"
        paddingX={1}
        backgroundColor={barColor}
        onMouseOver={() => setHovered(true)}
        onMouseOut={() => setHovered(false)}
      >
        <text
          flexGrow={1}
          wrapMode="none"
          fg={TOKENS.container.topbarText}
          attributes={TextAttributes.BOLD}
          content={topbarLabel(
            failed
              ? `${title ?? defaultTitle} · error`
              : (title ?? defaultTitle),
            focused,
            // paddingX on both sides; each action is " x " plus a 1-cell margin.
            width - 2 - allActions.length * 4,
          )}
        />
        {allActions.map((action) => (
          <TopbarAction key={action.label} action={action} />
        ))}
      </box>

      <box
        ref={bodyRef}
        visible={!collapsed}
        flexGrow={1}
        flexShrink={1}
        flexDirection="column"
        paddingX={SPACING.bodyX}
        paddingY={SPACING.bodyY}
        backgroundColor={TOKENS.container.body}
        overflow="hidden"
        onSizeChange={function (this: BoxRenderable) {
          measureBody(this);
        }}
      >
        <WidgetSizeContext value={size}>
          <TopbarContext value={topbar}>
            <ErrorBoundary key={resetKey} onError={setFailed}>
              <Suspense fallback={<Loading />}>
                {failed ? null : children}
              </Suspense>
            </ErrorBoundary>
            {failed && (
              <WidgetError
                error={failed}
                onReload={() => {
                  setFailed(null);
                  setResetKey((k) => k + 1);
                }}
              />
            )}
          </TopbarContext>
        </WidgetSizeContext>
      </box>
    </box>
  );
}

/** `⠿ ● Title`, truncated with `…` so the actions never shrink. */
function topbarLabel(title: string, focused: boolean, room: number): string {
  const prefix = `${GRIP} ${focused ? `${FOCUS_MARKER} ` : ""}`;
  const full = prefix + title;
  if (room <= 0 || full.length <= room) return full;
  if (room <= prefix.length + 1) return full.slice(0, room);
  return full.slice(0, room - 1) + "…";
}

function TopbarAction({ action }: { action: WidgetAction }) {
  const [hovered, setHovered] = useState(false);

  return (
    <text
      // Two spaces between icons (plan 02); the icon itself is padded.
      marginLeft={1}
      content={` ${action.icon} `}
      fg={hovered ? TOKENS.onPrimary : TOKENS.container.topbarText}
      bg={hovered ? TOKENS.primary : "transparent"}
      onMouseOver={() => setHovered(true)}
      onMouseOut={() => setHovered(false)}
      onMouseDown={(e) => {
        e.stopPropagation();
        action.onPress();
      }}
    />
  );
}

function Loading() {
  return (
    <box flexGrow={1} justifyContent="center" alignItems="center">
      <text fg={TOKENS.text.muted} content="Loading…" />
    </box>
  );
}

function WidgetError({
  error,
  onReload,
}: {
  error: Error;
  onReload: () => void;
}) {
  return (
    <box flexDirection="column" gap={SPACING.gap}>
      <text fg={TOKENS.primary} content={error.message || String(error)} />
      <box flexDirection="row">
        <Button label="Reload" variant="primary" onPress={onReload} />
      </box>
    </box>
  );
}

class ErrorBoundary extends Component<
  { onError: (error: Error) => void; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Content-area size of the widget currently being rendered. */
export function useWidgetSize(): WidgetSize {
  const ctx = useContext(WidgetSizeContext);
  if (!ctx) {
    throw new Error("useWidgetSize must be used within a WidgetContainer");
  }
  return ctx;
}

/**
 * Sets the widget's topbar title (e.g. "Study · Break") and action icons.
 * Pass a stable `actions` array (useMemo) to avoid re-rendering the topbar.
 */
export function useWidgetTopbar(
  title: string | undefined,
  actions: WidgetAction[] = NO_ACTIONS,
) {
  const ctx = useContext(TopbarContext);
  if (!ctx) {
    throw new Error("useWidgetTopbar must be used within a WidgetContainer");
  }

  useLayoutEffect(() => ctx.setTitle(title), [ctx, title]);
  useLayoutEffect(() => ctx.setActions(actions), [ctx, actions]);
}

const NO_ACTIONS: WidgetAction[] = [];
