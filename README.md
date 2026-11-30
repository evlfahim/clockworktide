# ClockworkTide

A browser timing puzzle where gears and tide cycles drive movement — gears rotate on their own clocks and tide gates open and close on a cycle, so you can only move when the machinery allows it, all under a countdown.

![Desktop](docs/screenshots/desktop.png)

![Mobile](docs/screenshots/mobile.png)

## Why ClockworkTide?

Generic puzzles are static; ClockworkTide adds real-time pressure and a level editor on top of a deterministic engine.

| Project                        | Static timing | Interactive gameplay | Level editor | Gear/tide mechanics |
| ------------------------------ | ------------- | -------------------- | ------------ | ------------------- |
| erlingm/puzzle                 | ✅            | ❌                   | ❌           | ❌                  |
| jordanjwatkins/america-offline | ❌            | ✅                   | ❌           | ❌                  |
| tompeel/TimingTrackerTest      | ✅            | ❌                   | ❌           | ❌                  |
| michelbr84/SudokuChallenge     | ✅            | ❌                   | ❌           | ❌                  |
| PeanutPiglet/SlimeTiming       | ❌            | ✅                   | ❌           | ❌                  |
| **ClockworkTide**              | ❌            | ✅                   | ✅           | ✅                  |

## Features

- **Gear-driven movement** — advance only when connected gears are in phase
- **Tide cycle mechanic** — water level rises/falls on a visible clock; gates open and close on a cycle
- **Time pressure** — per-level countdown and par time for scoring
- **Level editor** — drag-and-drop grid painter, gears, tide gates, goal tiles, live preview
- **Level export/import** — JSON, copy or download, validated on import
- **Scoring** — time bonus, gear-efficiency bonus, 0–3 star rating
- **Deterministic engine** — same seed + inputs → same result
- **Keyboard and touch** — arrows/WASD, swipe, tap buttons, pause/reset
- **Progression** — levels unlock in order, best times in localStorage
- **Accessibility** — high-contrast theme and reduced-motion mode

## Install and run

```bash
npm install
npm run dev        # start the dev server
```

Then open the printed URL. The app boots into the level select screen.

## Tests

```bash
npm test           # Vitest suite
npm run check      # lint + format check + tests + build
```

## How to play

- Grid-based puzzle. Start on the `S` tile, reach the `G` goal tile.
- **Gears** rotate continuously; moving onto a gear-controlled tile is only allowed when the gear is in phase.
- **Tide gates** block a tile while the tide is up; time your move through the open window.
- **Countdown**: reach the goal before it expires.
- **Scoring**: time bonus vs. par, gear-efficiency bonus, 0–3 stars. Best times stored in localStorage.
- **Controls**: arrow keys / WASD, swipe on the canvas, or tap the on-screen arrows. `P` (or Space) pauses, `R` resets.
- **Accessibility**: high-contrast and reduced-motion toggles in the header.

## How to edit levels

Open the editor from the level select screen.

- **Tools**: wall, start, goal, gear, tide gate, erase. Click/drag on the grid to paint.
- **Properties**: gears and tide gates have a period, initial phase, and (for gates) an `openFraction`. Edit in the properties panel.
- **Live preview**: the preview pane runs the level in real time as you edit.
- **Export/import**: copy or download the level as JSON; import validates and reports errors.

Level JSON schema (see `src/engine/level.ts`):

```json
{
  "id": "my-level",
  "name": "My Level",
  "width": 8,
  "height": 6,
  "tiles": [
    ["S", ".", "#"],
    [".", ".", "G"]
  ],
  "gears": [{ "id": "g1", "x": 2, "y": 0, "period": 2.5, "phase": 0 }],
  "tideGates": [{ "id": "t1", "x": 3, "y": 1, "period": 3, "phase": 0, "openFraction": 0.5 }],
  "countdown": 30,
  "parTime": 12,
  "seed": 42
}
```

- `tiles`: row-major grid of `.` (floor), `#` (wall), `S` (start), `G` (goal); must match `width`/`height`.
- `gears[]` / `tideGates[]`: `period` > 0; `phase` in [0, 1); `openFraction` in (0, 1].
- `countdown` and `parTime` must be > 0.

## Levels

- 8 handcrafted levels (`demoLevel` in `src/ui/demoLevel.ts` plus `level2`–`level8` in `src/ui/levels.ts`) plus 3 seed-generated levels (`src/ui/generator.ts`).
- The generator is deterministic: `generateLevel(seed)` always produces the same level, with a guaranteed-solvable path.

## Plugin API

The engine is framework-free and DOM-free, exported as a separate entry point:

```ts
import { createPlugin, createGame, step } from 'clockworktide/engine';
```

### Raw API

```ts
import { createGame, step, isWin, isLost, remainingTime } from 'clockworktide/engine';

let state = createGame(level);
state = step(state, { type: 'tick', dt: 1 / 60 });
state = step(state, { type: 'move', dir: 'right' });
```

### Plugin API (`createPlugin`)

`createPlugin(level, hooks)` returns a `PluginGame` with `tick(dt)`, `move(dir)`, `reset()`, `isPlaying()`, `isWon()`, `isLost()`, `remaining()`, and `dispose()`. Hooks let a host render or react without the engine touching the DOM. The host drives the loop (rAF/interval).

```ts
import { createPlugin } from 'clockworktide/engine';

const game = createPlugin(level, {
  onWin: (state) => console.log('won in', state.elapsed),
  onFrame: (state) => draw(state),
});

function loop(dt: number) {
  game.tick(dt);
  requestAnimationFrame(() => loop(1 / 60));
}
```

### Plugin hook signatures

All hooks are optional and receive the latest `GameState` (plus extra args where noted). They fire synchronously inside `tick()`/`move()`/`reset()`.

| Hook             | Signature                                               | Fires when                                     |
| ---------------- | ------------------------------------------------------- | ---------------------------------------------- |
| `onFrame`        | `(state: GameState) => void`                            | After every tick/move/reset                    |
| `onStatusChange` | `(state: GameState, prev: GameState['status']) => void` | Status changes (e.g. `playing` → `won`/`lost`) |
| `onWin`          | `(state: GameState) => void`                            | Status becomes `won`                           |
| `onLose`         | `(state: GameState) => void`                            | Status becomes `lost`                          |
| `onMove`         | `(state: GameState, dir: Direction) => void`            | A move actually advances the player            |

`Direction` is `'up' | 'down' | 'left' | 'right'`. `GameState` is the immutable-ish engine state (`status`, `player`, `elapsed`, `moves`, `remaining`, etc.) — read it, don't mutate it.

Because the engine is pure and deterministic, it can be embedded in Electron, Obsidian, VS Code webviews, or any other host. The editor and renderer are swappable shells around the same engine.

## Project layout

- `src/engine/` — pure engine: level schema/validation, game state, gear/tide math, win/lose, plugin API
- `src/ui/` — thin shell: renderer, HUD, editor, level select, scoring, storage, a11y, generator
- `src/main.ts` — app entry

## License

Private / unlicensed.
