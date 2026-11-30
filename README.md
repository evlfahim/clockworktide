# ClockworkTide

A browser timing puzzle where gears and tide cycles drive movement. Gears rotate on their own clocks and tide gates open and close on a cycle — you can only move when the machinery allows it, all under a countdown.

## Stack

TypeScript + Vite + Canvas/DOM, plain web app, no paid services.
Core engine in `src/engine` (pure functions, no DOM); the UI is a thin shell.

## Quick start

```bash
npm install
npm run dev        # start the dev server
```

Then open the printed URL. The app boots into the level select screen.

## Commands

- `npm run dev` — start the dev server
- `npm test` — run the Vitest suite
- `npm run lint` — ESLint
- `npm run format:check` / `npm run format` — Prettier check / write
- `npm run build` — typecheck (`tsc`) and build for production
- `npm run check` — lint + format check + tests + build (full gate)

## How to play

- Grid-based puzzle. You start on the `S` tile and must reach the `G` goal tile.
- **Gears** rotate continuously. Moving onto a gear-controlled tile is only allowed when the gear is in phase (active). Watch the gear animation — it shows the current phase.
- **Tide gates** block a tile while the tide is up. The gate opens for a fraction of its cycle (`openFraction`); time your move through the window.
- **Countdown**: each level has a time limit. Reach the goal before it expires to win; otherwise you lose.
- **Scoring**: time bonus (vs. par time), gear-efficiency bonus, and a 0–3 star rating per level. Best times are stored in `localStorage` and drive level unlocks (levels unlock in order).
- **Controls**: arrow keys / WASD to move, or swipe on the canvas / tap the on-screen arrows. `P` (or Space) pauses, `R` resets. Pause and reset are also in the footer.
- **Accessibility**: high-contrast theme and reduced-motion mode are toggled in the header (and respect `prefers-reduced-motion`).

## How to edit levels

Open the editor from the level select screen.

- **Tools**: wall, start, goal, gear, tide gate, erase. Click/drag on the grid to paint.
- **Gears and tide gates** have a period (seconds per rotation/cycle), an initial phase, and (for gates) an `openFraction`. Edit these in the properties panel for the selected entity.
- **Live preview**: the preview pane shows the level running in real time as you edit.
- **JSON export/import**: export the current level as JSON (copy/download) and import a JSON level back in. Levels are validated on import — invalid levels report errors instead of loading.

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
- `gears[]` / `tideGates[]`: `period` must be > 0; `phase` in [0, 1); `openFraction` in (0, 1].
- `countdown` and `parTime` must be > 0.

## Levels

- 8 handcrafted levels (`demoLevel` in `src/ui/demoLevel.ts` plus `level2`–`level8` in `src/ui/levels.ts`) plus 3 seed-generated levels (`src/ui/generator.ts`).
- The generator is deterministic: `generateLevel(seed)` always produces the same level for a given seed, with a guaranteed-solvable path.

## Turning the engine into a plugin

The engine is framework-free and DOM-free. It is exported as a separate entry point:

```ts
import { createPlugin, createGame, step } from 'clockworktide/engine';
// or directly: import { createPlugin } from './src/engine';
```

### Raw API

```ts
import { createGame, step, isWin, isLost, remainingTime } from 'clockworktide/engine';

let state = createGame(level);
state = step(state, { type: 'tick', dt: 1 / 60 }); // advance time
state = step(state, { type: 'move', dir: 'right' }); // attempt a move
```

### Plugin API (`createPlugin`)

`createPlugin(level, hooks)` returns a `PluginGame` with `tick(dt)`, `move(dir)`, `reset()`, `isPlaying()`, `isWon()`, `isLost()`, `remaining()`, and `dispose()`. Hooks (`onFrame`, `onStatusChange`, `onWin`, `onLose`, `onMove`) let a host render or react without the engine touching the DOM. The host drives the loop (rAF/interval).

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

Because the engine is pure and deterministic (same seed + inputs → same result), it can be embedded in Electron, Obsidian, VS Code webviews, or any other host. The editor and renderer are swappable shells around the same engine.

## Project layout

- `src/engine/` — pure engine: level schema/validation, game state, gear/tide math, win/lose, plugin API
- `src/ui/` — thin shell: renderer, HUD, editor, level select, scoring, storage, a11y, generator
- `src/main.ts` — app entry

## License

Private / unlicensed.
