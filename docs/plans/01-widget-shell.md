# Plan: Widget Shell

> Status: **planned** — not started.
> Related: [02-widget-container-design.md](./02-widget-container-design.md)

## Goal

Turn the app into a **shell** that hosts N independent **widgets**. Pomodoro and
Drafts become the first two widgets. The shell provides:

- **Tabs** — each tab is a named page that holds its own list of widgets.
- **Vertical scrolling** — when the widgets in a tab are taller than the terminal, the tab scrolls.
- **Drag and drop** — users rearrange widgets inside a tab and move them between tabs.
- **Persistence** — the layout (tabs, widget order, each widget's settings) is saved and restored.

## Where we are today

| Today | Problem for a widget shell |
|---|---|
| `App.tsx` renders `PomodoroView` and `DraftsView` directly, and wraps everything in `ConfigProvider` + `DraftsProvider`. | The shell knows about every feature. Widgets share global providers instead of owning their state. |
| `useKeyboard` in `PomodoroView` listens globally (space = play/pause). | With N widgets, every widget would react to every key. |
| `Modal` is `position="absolute"` over 100% of the screen. | A widget's modal covers the whole shell; no rule for who owns the overlay. |
| `useDimensionsBreakpoints` reads **terminal** size. | Widgets need breakpoints based on **their own** container size, not the terminal. |
| `--only pomodoro|drafts` and `--title` flags. | Become "open this tab/widget" and a shell title. |
| Colours are hard-coded per component (`PALETTE.DARK_GRAY`, `borderStyle="rounded"`). | Replaced by the shared widget container (see plan 02). |

## Target architecture

```
src/
  index.tsx               # boot: parse CLI, create renderer, render <Shell/>
  shell/
    Shell.tsx             # topbar/tabs + active tab body
    TabBar.tsx            # wraps <tab-select>, add/rename/close tab
    TabBody.tsx           # <scrollbox> with the tab's widgets in order
    WidgetSlot.tsx        # mounts one widget instance inside <WidgetContainer>
    dnd/
      DragContext.tsx     # drag state: source, pointer, drop target
      DropIndicator.tsx   # the line/gap shown where the widget will land
    layout/
      layoutStore.ts      # reducer: add/remove/move widget, add/remove tab
      layoutService.ts    # read/write ~/.config/pomodoro/layout.json
    focus/
      FocusContext.tsx    # which widget instance is focused
  widgets/
    registry.ts           # list of available WidgetDefinitions
    pomodoro/
      index.ts            # exports the WidgetDefinition
      PomodoroWidget.tsx
      useCountdown.ts, countdown.ts, audio.ts ...
    drafts/
      index.ts
      DraftsWidget.tsx
      draftsContext.tsx, drafts.ts (service), components/...
  ui/                     # design system (plan 02)
    tokens.ts
    WidgetContainer.tsx
    Button.tsx, Modal.tsx, Show.tsx
```

Rule: **`shell/` never imports from `widgets/<name>/`** except through
`widgets/registry.ts`. **Widgets never import from each other**, only from `ui/`
and from the widget SDK types.

## The widget contract

```ts
// src/shell/types.ts
export type WidgetDefinition<TSettings = unknown> = {
  type: string;                 // "pomodoro" — stable id, stored in layout.json
  title: string;                // default title shown in the topbar
  defaultSettings: TSettings;
  minHeight?: number;           // rows; shell never shrinks the widget below this
  allowMultiple?: boolean;      // e.g. two pomodoros with different timers
  Component: (props: WidgetProps<TSettings>) => ReactNode;
};

export type WidgetProps<TSettings> = {
  instanceId: string;           // unique per placed widget
  settings: TSettings;
  updateSettings: (next: TSettings) => void;   // persisted by the shell
  isFocused: boolean;
  size: { width: number; height: number };     // container size, for breakpoints
  setTitle: (title: string) => void;           // e.g. "Pomodoro — 12:31"
  setActions: (actions: WidgetAction[]) => void; // buttons in the topbar
};
```

Each widget owns its providers. `DraftsProvider` moves inside `DraftsWidget`;
`ConfigProvider` becomes the pomodoro widget's settings (`updateSettings`).
Shared state lives only in the shell (layout, focus, drag).

### Shell services given to widgets (via hooks)

- `useWidgetKeyboard(handler)` — like `useKeyboard`, but only fires when the widget is focused.
- `useWidgetModal()` — opens a modal that the shell renders above everything, owned by the instance.
- `useWidgetStorage(instanceId)` — a folder under `~/.config/pomodoro/widgets/<type>/` for data (drafts live here).
- `useWidgetSize()` — container size; replaces terminal-based breakpoints inside widgets.

## Layout persistence

`~/.config/pomodoro/layout.json`:

```json
{
  "version": 1,
  "activeTab": "focus",
  "tabs": [
    {
      "id": "focus",
      "name": "Focus",
      "widgets": [
        { "instanceId": "w_01", "type": "pomodoro", "settings": { "pomodoro": 25, "shortBreak": 5, "longBreak": 15, "longBreakInterval": 4 } },
        { "instanceId": "w_02", "type": "drafts", "settings": {} }
      ]
    }
  ]
}
```

- Missing file → create a default layout equal to today's screen (one tab: Pomodoro + Drafts).
- Unknown `type` (widget removed) → keep the entry, render a "widget not available" placeholder, never drop user data.
- `version` field allows migrations later.
- Writes are debounced (reuse `useDebounce`).
- CLI timer flags (`-p -s -l -i`) override the settings of the first pomodoro widget for that run only, so current usage keeps working.

## Tabs

- Built on OpenTUI `<tab-select>`, styled with the design tokens.
- Keys: `ctrl+←/→` (or `alt+1..9`) switch tab; `ctrl+t` new tab; rename/close from a tab menu.
- Each tab keeps its own scroll position and its widgets stay **mounted** when hidden, so a running timer does not reset when you switch tabs. (Pomodoro audio/countdown must keep running in a background tab.)

## Vertical scrolling

- `TabBody` is a `<scrollbox scrollY>` holding a column of `WidgetSlot`s with a 1-row gap.
- Each widget gets its natural height, clamped to `minHeight`. Widgets that need more space (Drafts editor) declare a preferred height; the editor scrolls internally.
- Mouse wheel scrolls the tab unless the pointer is over a widget that consumes scroll (editor).
- Keyboard: `pgup/pgdn` scroll the tab; focusing a widget scrolls it into view.
- Consider `viewportCulling` for many widgets.

## Drag and drop

Terminal mouse support gives us `onMouseDown`, `onMouseDrag`, `onMouseDragEnd`, `onMouseDrop` and `onMouseUp` on boxes.

1. **Drag handle** = the widget's blue topbar (plan 02). Dragging starts after the pointer moves ≥1 cell, so a click on topbar buttons still works.
2. While dragging: the source widget dims, a ghost (topbar only) follows the pointer row, and a **drop indicator** (a 1-row white line) appears between widgets.
3. Drop position = before/after the widget under the pointer, by comparing pointer `y` with that widget's middle row.
4. Hovering a tab label for ~500 ms switches to that tab → drop moves the widget to that tab.
5. Near the top/bottom edge of the scroll area, auto-scroll.
6. `esc` cancels the drag.

**Keyboard alternative (accessibility, and the first thing to build):** with a widget focused, `ctrl+↑/↓` moves it up/down, `ctrl+shift+←/→` moves it to the previous/next tab. Drag and drop and keyboard both call the same `moveWidget(instanceId, toTab, toIndex)` action.

Layout is a **single column** in v1. Side-by-side columns (half-width widgets) are a later extension: `widgets` would become rows of 1–2 items.

## Adding / removing widgets

- Shell command `ctrl+n` (or a `+` button at the end of a tab) opens a picker listing `registry.ts` entries.
- Topbar `×` action removes a widget, with a confirmation if the widget reports unsaved state.

## Implementation phases

Each phase is shippable and keeps the app working.

1. **Design system first** — build `ui/tokens.ts` and `WidgetContainer` (plan 02) and wrap the two current views in it. No behaviour change.
2. **Extract widgets** — move code into `widgets/pomodoro` and `widgets/drafts`, each exporting a `WidgetDefinition`. Move `DraftsProvider` into the drafts widget, pomodoro config into widget settings. `App` still renders the two in fixed order via the registry.
3. **Focus + scoped keyboard + scoped modals** — `FocusContext`, `useWidgetKeyboard`, `useWidgetModal`, `useWidgetSize`; replace global `useKeyboard` and terminal breakpoints inside widgets.
4. **Layout store + persistence** — `layout.json`, default layout, CLI overrides, `--only` mapped to a filter.
5. **Vertical scrolling** — `TabBody` with `<scrollbox>`.
6. **Tabs** — `TabBar`, multiple tabs, keep hidden tabs mounted.
7. **Reordering by keyboard** — `moveWidget` action + shortcuts.
8. **Mouse drag and drop** — `DragContext`, drop indicator, cross-tab drop, auto-scroll.
9. **Add/remove widgets** — picker and remove action; multiple pomodoro instances.

## Open questions

- Should the project/binary be renamed now that it is more than a pomodoro? (Config folder `~/.config/pomodoro` would need a migration.)
- Third-party widgets (loaded from `~/.config/pomodoro/widgets/*.tsx` at runtime) — in scope later, or only built-in widgets?
- Should hidden tabs stay mounted (simpler, timers keep running) or unmount with state lifted to the shell (lighter)? Plan assumes **mounted**.
- Single global "now focusing" sound/notification vs per-widget audio when several pomodoros run.

## Done when

- Pomodoro and Drafts live under `src/widgets/` and the shell imports them only through the registry.
- A user can create tabs, add/remove widgets, reorder them by keyboard and by mouse, and the layout survives a restart.
- Two pomodoro widgets can run side by side with different timers.
- Keys typed into one widget never trigger another widget.
