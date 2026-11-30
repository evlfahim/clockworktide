# Changelog

All notable changes to this project are documented here.

## [0.1.0]

### Added

- Deterministic engine: grid state, gear phase math, tide cycle, movement rules, win/lose detection
- Level JSON schema with validation (grid, gears, tide gates, goal, countdown, par time, seed)
- Canvas renderer: animated gears, tide overlay, countdown timer, score HUD
- Keyboard (arrows/WASD, P/Space pause, R reset) and touch (swipe, tap buttons) controls
- Level editor: drag-and-drop grid painter, gear/tide/goal placement, live preview, JSON export/import (copy/download)
- Scoring: time bonus, gear-efficiency bonus, 0–3 star rating
- Progression: levels unlock in order, best-time tracking in localStorage
- Accessibility: high-contrast theme and reduced-motion mode
- 8 handcrafted levels plus a seed-based deterministic generator
- Plugin API: `createGame`, `step`, `createPlugin` with `onFrame`/`onStatusChange`/`onWin`/`onLose`/`onMove` hooks
