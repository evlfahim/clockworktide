# ClockworkTide

> ClockworkTide is a browser timing puzzle where gears and tide cycles drive movement, adding real-time pressure and a level editor to generic puzzles.

Task: ClockworkTide: browser timing puzzle where gears and tide cycles control movement; better than generic puzzles by adding time pressure and a level editor #game #web _(idea from Jarvis)_

## Why it is better than what exists

- erlingm/puzzle: static timing numbers with no interactive gameplay
- jordanjwatkins/america-offline: rhythm timing but no level editor or gear/tide mechanics
- tompeel/TimingTrackerTest: test-only timing, no game loop or progression
- michelbr84/SudokuChallenge: static difficulty levels with no time-pressure mechanics
- PeanutPiglet/SlimeTiming: time-based but no authoring tools or modular core

## Features

- Gear-driven movement: player advances only when connected gears are in phase
- Tide cycle mechanic: water level rises/falls on a visible clock, blocking or enabling paths
- Time pressure: each level has a countdown and a par time for scoring
- Level editor: drag-and-drop grid, gears, tide gates, and goal tiles with live preview
- Level export/import as JSON so levels can be shared and embedded
- Score system: time bonus, gear-efficiency bonus, and star rating per level
- Deterministic engine: same seed and inputs always produce the same result
- Keyboard and touch controls with a pause/reset
- Progression: levels unlock in order, with best-time tracking in localStorage
- Accessibility: high-contrast mode and reduced-motion option

## Stack

TypeScript + Vite + Canvas/DOM, plain web app, no paid services; core engine in a framework-free module with Vitest tests

## Becoming a plugin

Core logic lives in src/engine (pure functions, no DOM); the UI is a thin shell. To wrap as a plugin, expose the engine as an ES module/npm package (e.g. clockworktide-engine) and let hosts import createGame(level), step(state, input), and render hooks; the editor and renderer can be swapped for any host (Electron, Obsidian, VS Code webview).

## Steps

- [x] 1. Scaffold Vite + TypeScript project with npm, add Vitest, and commit a passing smoke test
- [x] 2. Define the level JSON schema (grid, gears, tide gates, goal, par time) and validate it with a schema checker
- [x] 3. Implement the deterministic engine: grid state, gear phase math, tide cycle, movement rules, win/lose detection
- [x] 4. Write unit tests for gear phase, tide cycle, movement, and win/lose edge cases
- [x] 5. Build the game renderer: canvas grid, animated gears, tide overlay, countdown timer, and score HUD
- [x] 6. Add keyboard/touch input, pause/reset, and localStorage best-time tracking
- [x] 7. Build the level editor: grid painter, gear/tide/goal placement, live preview, and JSON export/import
- [x] 8. Add level progression and star ratings with a level select screen
- [x] 9. Add accessibility options: high-contrast theme and reduced-motion mode
- [x] 10. Add a demo level set (5-8 handcrafted levels) and a seed-based generator for extra levels
- [x] 11. Wire the engine as a separate package entry point with a plugin API (createGame, step, render hooks)
- [x] 12. Run full test suite, add a lint/format check, and verify the build
- [x] 13. Write the README: how to run locally, how to play, how to edit levels, and how to turn the engine into a plugin
- [x] 14. Wire P/R keys (and align footer hint with README) in the keydown handler
- [ ] 15. Add touch swipe gestures on the canvas in addition to tap buttons
- [ ] 16. Add a JSON download button alongside Copy JSON in the editor
- [ ] 17. Support drag-painting in the level editor and fix the levels.ts/demoLevel.ts doc inaccuracy plus document plugin hook signatures
