# Pomodoro CLI

A simple terminal-based Pomodoro timer with a built-in text editor for keeping notes and drafts—all in one place.

![Pomodoro CLI showcase](./docs/pomodoro-tui-showcase--full.mp4)

## Features

- Pomodoro timer with play, pause, and reset controls
- Short and long breaks
- Configurable timer durations and cycle interval
- Built-in text editor for notes and drafts
- Configurable layout: place any number of timers and draft editors anywhere on screen
- Responsive widgets that adapt to the space they get
- Automatic local storage for your drafts

## How It Works

The first time you run Pomodoro CLI, it creates the following directory for storing your drafts:

```text
$HOME/.config/pomodoro/
```

The interface is made of independent **widgets**:

1. **Timer** (`timer`) — An optional title, the current session, and controls to start, pause, and reset it.
2. **Drafts** (`drafts`) — A simple text editor plus an explorer listing your saved drafts.

You can put as many widgets as you want on the screen (see [Layout](#layout)). Each one has its own state: every timer runs its own countdown, and every drafts widget has its own open draft.

Start the application by running:

```bash
pomodoro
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
pomodoro --pomodoro 10 --short-break 3 --long-break 6 --interval 7
```

Short-form options are also available:

```bash
pomodoro -p 10 -s 3 -l 6 -i 7
```

### Available Options

| Short option | Long option | Description |
|---|---|---|
| `-p` | `--pomodoro` | Pomodoro duration in minutes |
| `-s` | `--short-break` | Short-break duration in minutes |
| `-l` | `--long-break` | Long-break duration in minutes |
| `-i` | `--interval` | Number of Pomodoros before a long break |
| `-e` | `--export` | Copy an existing draft to the current working directory and exit |
| | `--layout` | Layout preset (`default`, `timer`, `drafts`) or path to a layout JSON file |

## Layout

The screen is described by a layout tree: **splits** divide the space into a row or a column, and **widgets** are the leaves.

The layout is chosen in this order:

1. `--layout <preset or file>`
2. `~/.config/pomodoro/layout.json`, if it exists
3. The `default` preset (a timer above a drafts widget)

Presets:

| Preset | Content |
|---|---|
| `default` | Timer with the "Pomodoro" title above a drafts widget |
| `timer` | Only a timer |
| `drafts` | Only a drafts widget |

Example `~/.config/pomodoro/layout.json` with two timers side by side above two drafts widgets:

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
        { "widget": "drafts", "size": "60%", "props": { "file": "notes.md" } },
        { "widget": "drafts" }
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
| `id` | any | Optional unique id. Generated from the position when omitted |

Widget props:

| Widget | Prop | Description |
|---|---|---|
| `timer` | `title` | Text shown above the countdown |
| `timer` | `pomodoro`, `shortBreak`, `longBreak`, `longBreakInterval` | Override the command-line defaults for this timer |
| `drafts` | `file` | Draft opened on start (created on the first save if it does not exist) |

A full timer (title, countdown and buttons) needs 15 rows. Invalid layouts are reported with the path of the wrong field, e.g. `$.children[0].props.pomodoro must be a positive integer, got -1`.

The draft list is shared by all drafts widgets. If the same draft is open in two widgets, the last one to save wins; the editors are not kept in sync.

## Keyboard

Widgets react to the keyboard only while they are **active** (highlighted border). Click a widget to activate it.

| Key | Action |
|---|---|
| `Alt+N` / `Alt+P` | Activate the next / previous widget |
| `Space` | Pause or resume the active timer |
| `Alt+I` | Toggle the debug console |

## Exporting Drafts

Drafts are stored under `~/.config/pomodoro/drafts/`. The `--export` (short: `-e`) flag copies one of those drafts into the directory where the command was executed, then exits without launching the timer.

Pass the bare filename of an existing draft:

```bash
pomodoro --export notes.md
# or
pomodoro -e notes.md
```

This copies `~/.config/pomodoro/drafts/notes.md` to `./notes.md` in the current working directory, overwriting any existing file with the same name.

Behavior notes:

- Only bare filenames are accepted (`notes.md`, not `sub/notes.md`).
- If the draft does not exist, the command returns an error. 
- If a file with the same name already exists in the current directory, it is overwritten.

## Compact Mode

Each widget adapts to the space it gets. A timer drops its title, then its buttons, and then switches to a smaller font. A drafts widget is hidden when there is no room for it. Use `Space` on the active timer when its buttons are hidden.

## Build from Source

### Prerequisites

Install the [Bun runtime](https://bun.sh/) before building the project.

### Build

Clone the repository, install its dependencies, and compile the executable:

```bash
bun install
bun run compile
```

The compiled executable will be generated as `pomodoro.exe`.

Run it from your terminal:

```bash
./pomodoro.exe
```

You can optionally add the executable to your system's `PATH` so it can be launched from anywhere with:

```bash
pomodoro
```


