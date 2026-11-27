# weeggi

A terminal app made of widgets: Pomodoro timers and text editors for notes and drafts, all in one place. (Formerly *Pomodoro CLI*.)

![weeggi showcase](./docs/pomodoro-tui-showcase--full.mp4)

## Features

- Pomodoro timer with play, pause, and reset controls
- Short and long breaks
- Configurable timer durations and cycle interval
- Built-in text editor for notes and drafts
- Dashboard grid: place any number of timers and draft editors, with a saved arrangement per terminal width
- Responsive widgets that adapt to the space they get
- Automatic local storage for your drafts

## How It Works

weeggi stores everything under:

```text
$HOME/.config/weeggi/
```

If you used the app before the rename, the first run moves `~/.config/pomodoro/` there and puts your old drafts into the first drafts widget, and prints a short notice when it does.

The interface is made of independent **widgets**. Each one has a blue topbar with its name and status (e.g. `⠿ ● Pomodoro · Short break (paused)`) above a gray body:

1. **Timer** (`timer`) — The countdown and controls to start, pause, and reset it. The topbar shows its title and the current session.
2. **Drafts** (`drafts`) — A simple text editor plus an explorer listing your saved drafts.

You can put as many widgets as you want on the screen (see [Layout](#layout)). Each one has its own state: every timer runs its own countdown, and every drafts widget has its own drafts.

Start the application by running:

```bash
weeggi
```

## Timer Configuration

By default, the timer uses the following configuration:

| Setting | Default |
|---|---:|
| Pomodoro | 15 minutes |
| Short break | 5 minutes |
| Long break | 15 minutes |
| Long-break interval | Every 3 Pomodoros |

After the configured number of Pomodoro sessions, a long break replaces the next short break and the cycle starts again.

You can customize these values with command-line options. They are the defaults for every timer in the layout; a timer can override them in its `settings` (see [Layout](#layout)).

```bash
weeggi --pomodoro 10 --short-break 3 --long-break 6 --interval 7
```

Short-form options are also available:

```bash
weeggi -p 10 -s 3 -l 6 -i 7
```

### Available Options

| Short option | Long option | Description |
|---|---|---|
| `-p` | `--pomodoro` | Pomodoro duration in minutes |
| `-s` | `--short-break` | Short-break duration in minutes |
| `-l` | `--long-break` | Long-break duration in minutes |
| `-i` | `--interval` | Number of Pomodoros before a long break |
| `-e` | `--export` | Copy a draft (`<file>` or `<widget id>/<file>`) to the current working directory and exit |
| | `--layout` | Layout file, or a preset (`default`, `timer`, `drafts`); see [Layout](#layout) |

## Tabs

The top row lists the tabs. Each tab has its own dashboard grid of widgets. Tabs you are not looking at keep running: timers keep counting and editors keep their text.

- Click a tab (or press `Alt+1`…`Alt+9`) to show it; `Alt+[` / `Alt+]` go to the previous / next tab.
- `+ Tab` (or `Ctrl+T`) adds a tab.
- Click the active tab again to rename it; click its `×` to close it (asks first; the last tab cannot be closed).
- When the tabs do not fit, the bar scrolls sideways (mouse wheel over it); `‹` / `›` show that more tabs are hidden.

## Layout

Widgets sit on a **dashboard grid**. Each widget covers a rectangle of grid cells: columns across, terminal rows down (1 grid row = 1 terminal row, including the 1-row gap below each widget). Widgets never overlap and never leave holes: everything floats up as far as it can.

The number of columns depends on the terminal width:

| Terminal width | Columns |
|---|---|
| 160 or more | 12 |
| 120 – 159 | 8 |
| 80 – 119 | 6 |
| 50 – 79 | 4 |
| under 50 | 1 (widgets stacked in reading order) |

Each column count keeps **its own arrangement**. Until you change the arrangement at a column count, it is derived from the nearest wider one. A widget is never made narrower than it needs (a drafts widget needs 40 characters); when the grid is taller than the terminal it scrolls (`PgUp` / `PgDn`, mouse wheel).

### Adding and removing widgets

- **Add:** `+ Widget` in the tab bar or `Ctrl+N` opens the widget list (`↑`/`↓`, `Enter`). The new widget goes into the first free spot of the tab at every column count.
- **Remove:** `×` in the widget's topbar (or Remove in its `⚙` menu), after a confirmation.

Removed widgets and the widgets of a closed tab are moved to `~/.config/weeggi/trash/<id>/`: the widget's files (e.g. a drafts widget's drafts) plus `.weeggi-widget.json` with its type, settings and tab. Nothing empties the trash; delete it by hand when you no longer need it. To bring a drafts widget back, add a new drafts widget and copy the files into its folder (`~/.config/weeggi/widgets/drafts/<new id>/`).

### Arranging widgets

Moving or resizing a widget changes the arrangement for the current column count only, and pushes the widgets in the way down.

With the mouse:

- **Move:** drag a widget by its topbar. Corner marks show where it will land and the other widgets make room as you go. Drop it on a tab label to move it to the bottom of that tab. Near the top or bottom edge the grid scrolls. `Esc` cancels.
- **Resize:** drag the `◢` corner (bottom right, shown on hover and on the active widget).

Without the mouse, use the keyboard (see [Keyboard](#keyboard)) or the `⚙` menu in the widget's topbar, which also works in terminals that do not pass `Ctrl+Shift+arrows` through. The `⚙` menu can also move the widget to another tab (its state, e.g. a running countdown, starts over there).

### layout.json

weeggi saves the layout to `~/.config/weeggi/layout.json` after every change. You can still edit it by hand while weeggi is closed; mistakes are reported with the path of the wrong field, e.g. `$.tabs[0].widgets[1].settings.pomodoro must be a positive integer, got -1`.

```json
{
  "version": 1,
  "activeTab": "t_main",
  "tabs": [
    {
      "id": "t_main",
      "name": "Main",
      "widgets": [
        { "id": "w_k3f9a", "type": "timer", "settings": { "title": "Focus" } },
        { "id": "w_p01xz", "type": "timer", "settings": { "title": "Study", "pomodoro": 50 } },
        { "id": "w_drafts", "type": "drafts", "settings": { "file": "notes.md" } }
      ],
      "layouts": {
        "12": [
          { "id": "w_k3f9a", "x": 0, "y": 0, "w": 6, "h": 12 },
          { "id": "w_p01xz", "x": 6, "y": 0, "w": 6, "h": 12 },
          { "id": "w_drafts", "x": 0, "y": 12, "w": 12, "h": 20 }
        ]
      }
    }
  ]
}
```

| Field | Description |
|---|---|
| `widgets[].id` | Unique id (letters, digits, `_`, `-`, inner dots). Generated and written back when missing. A drafts widget stores its files in a folder named after it, so don't change it |
| `widgets[].type` | `timer`, `drafts`, or a [third-party widget](#third-party-widgets). A widget whose type is not installed is kept and shown as "Widget not available" |
| `widgets[].settings` | Widget options (below) |
| `widgets[].collapsed` | `true` when collapsed to its topbar |
| `layouts` | Arrangement per column count (`"12"`, `"8"`, `"6"`, `"4"`, `"1"`): `x`, `w` in columns, `y`, `h` in rows. Widgets missing from a layout are placed in the first free spot |

Widget settings:

| Widget | Setting | Description |
|---|---|---|
| `timer` | `title` | Name shown in the topbar (default `Timer`) |
| `timer` | `pomodoro`, `shortBreak`, `longBreak`, `longBreakInterval` | Override the command-line defaults for this timer |
| `drafts` | `file` | Draft opened on start (the last one you opened is remembered) |

A full timer (topbar, countdown and buttons) needs 12 rows. Each drafts widget has its own drafts, stored in `~/.config/weeggi/widgets/drafts/<id>/`.

A `layout.json` in the old split-tree format (`"split"` / `"children"`) is converted on the first run, keeping widget ids so drafts stay where they are.

### `--layout`

| Value | Effect |
|---|---|
| a file path | Use that file instead of `~/.config/weeggi/layout.json` (changes are saved to it) |
| `default` | A timer above a drafts widget (also used when there is no `layout.json`) |
| `timer`, `drafts` | Only that widget |

The presets are not saved: changes made while using one are lost on exit.

## Keyboard

Widgets react to the keyboard only while they are **active**: a lighter topbar with a `●` before the title. Click a widget to activate it. Each tab remembers its active widget. While a dialog is open, only the dialog gets the keyboard (`Esc` closes it).

| Key | Action |
|---|---|
| `Alt+1` … `Alt+9` | Show tab 1 … 9 |
| `Alt+[` / `Alt+]` (or `Ctrl+PgUp` / `Ctrl+PgDn`) | Previous / next tab |
| `Ctrl+T` | New tab |
| `Ctrl+N` | Add a widget to the tab |
| `Alt+N` / `Alt+P` | Activate the next / previous widget of the tab (reading order) |
| `Ctrl+←/→/↑/↓` | Move the active widget (left/right one column; up/down past the neighbouring widget) |
| `Ctrl+Shift+←/→` | Make the active widget narrower / wider |
| `Ctrl+Shift+↑/↓` | Make the active widget shorter / taller |
| `Space` | Pause or resume the active timer |
| `PgUp` / `PgDn` | Scroll the grid |
| `Alt+I` | Toggle the debug console |

## Exporting Drafts

The `--export` (short: `-e`) flag copies a draft into the directory where the command was executed, then exits without opening the app.

```bash
weeggi --export notes.md
# or, to pick the drafts widget explicitly
weeggi -e w_drafts/notes.md
```

A bare filename is searched in every drafts widget's folder:

- Found in one widget: it is copied to `./notes.md`, overwriting any existing file with the same name.
- Found in several: nothing is copied, and the error lists the widget ids, e.g. `the draft 'notes.md' exists in more than one drafts widget (w_drafts, notes); use -e w_drafts/notes.md`.
- Not found: the command returns an error.

Only `<file>` and `<widget id>/<file>` are accepted (no other paths).

## Compact Mode

Each widget adapts to the space it gets. A timer drops its buttons, then switches to a smaller font. A drafts widget hides its explorer when it is narrow. Use `Space` on the active timer when its buttons are hidden.

Click `▾` in a widget's topbar to collapse it to the topbar; `▸` expands it again. Widgets below a collapsed one move up, and the collapsed state is saved.

## Design Gallery

`bun run gallery` opens a screen with every widget state (default, focused, actions, collapsed, error, loading) and every component (buttons, list, text and surfaces), for reviewing the design. The colours are defined in `src/ui/tokens.ts`.

## Build from Source

### Prerequisites

Install the [Bun runtime](https://bun.sh/) before building the project.

### Build

Clone the repository, install its dependencies, and compile the executable:

```bash
bun install
bun run compile
```

The compiled executable will be generated as `weeggi.exe` on Windows (`weeggi` elsewhere).

Run it from your terminal:

```bash
./weeggi.exe
```

You can optionally add the executable to your system's `PATH` so it can be launched from anywhere with:

```bash
weeggi
```
