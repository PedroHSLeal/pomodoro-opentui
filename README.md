# weeggi

A terminal app made of widgets: Pomodoro timers and text editors for notes and drafts, all in one place. (Formerly *Pomodoro CLI*.)

![weeggi showcase](./docs/pomodoro-tui-showcase--full.mp4)

## Features

- Pomodoro timer with play, pause, and reset controls
- Short and long breaks
- Configurable timer durations and cycle interval
- Built-in text editor for notes and drafts
- Configurable layout: place any number of timers and draft editors anywhere on screen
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

You can customize these values with command-line options. They are the defaults for every timer in the layout; a timer can override them in its `props` (see [Layout](#layout)).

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
| | `--layout` | Layout preset (`default`, `timer`, `drafts`) or path to a layout JSON file |

## Layout

The screen is described by a layout tree: **splits** divide the space into a row or a column, and **widgets** are the leaves.

The layout is chosen in this order:

1. `--layout <preset or file>`
2. `~/.config/weeggi/layout.json`, if it exists
3. The `default` preset (a timer above a drafts widget)

Presets:

| Preset | Content |
|---|---|
| `default` | Timer with the "Pomodoro" title above a drafts widget |
| `timer` | Only a timer |
| `drafts` | Only a drafts widget |

Example `~/.config/weeggi/layout.json` with two timers side by side above two drafts widgets:

```json
{
  "split": "column",
  "children": [
    {
      "split": "row",
      "size": 15,
      "children": [
        { "widget": "timer", "props": { "title": "Focus" } },
        { "widget": "timer", "props": { "title": "Study", "pomodoro": 50, "shortBreak": 10 } }
      ]
    },
    {
      "split": "row",
      "children": [
        { "id": "notes", "widget": "drafts", "size": "60%", "props": { "file": "notes.md" } },
        { "id": "scratch", "widget": "drafts" }
      ]
    }
  ]
}
```

Node fields:

| Field | Applies to | Description |
|---|---|---|
| `split` | split | `"row"` (side by side) or `"column"` (stacked) |
| `children` | split | Non-empty list of nodes |
| `widget` | widget | `"timer"` or `"drafts"` |
| `props` | widget | Widget options (below) |
| `size` | any | Cells (`15`) or a percentage (`"60%"`) along the parent's direction. Nodes without a size share the remaining space |
| `id` | any | Optional unique id (letters, digits, `_`, `-`, inner dots). Generated from the position when omitted. **Give drafts widgets an id**: their drafts are stored in a folder named after it, so a generated id changes when you rearrange the layout |

Widget props:

| Widget | Prop | Description |
|---|---|---|
| `timer` | `title` | Name shown in the topbar (default `Timer`) |
| `timer` | `pomodoro`, `shortBreak`, `longBreak`, `longBreakInterval` | Override the command-line defaults for this timer |
| `drafts` | `file` | Draft opened on start (created on the first save if it does not exist) |

A full timer (topbar, countdown and buttons) needs 11 rows. Invalid layouts are reported with the path of the wrong field, e.g. `$.children[0].props.pomodoro must be a positive integer, got -1`.

Each drafts widget has its own drafts, stored in `~/.config/weeggi/widgets/drafts/<id>/`. The presets use the id `w_drafts`, so `default` and `drafts` show the same drafts.

## Keyboard

Widgets react to the keyboard only while they are **active**: a lighter topbar with a `●` before the title. Click a widget to activate it.

| Key | Action |
|---|---|
| `Alt+N` / `Alt+P` | Activate the next / previous widget |
| `Space` | Pause or resume the active timer |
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

Click `▾` in a widget's topbar to collapse it to the topbar; `▸` expands it again.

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
