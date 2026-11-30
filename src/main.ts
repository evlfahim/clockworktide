import './style.css';
import { createGame, step, ENGINE_VERSION, type GameState } from './engine';
import { Renderer, renderHud } from './ui/renderer';
import { demoLevel } from './ui/demoLevel';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <main class="app">
    <header class="app-header">
      <h1>ClockworkTide</h1>
      <p class="subtitle">Gears and tide cycles drive movement · engine v${ENGINE_VERSION}</p>
    </header>
    <section class="game-shell">
      <div class="canvas-wrap"><canvas id="game-canvas" aria-label="ClockworkTide game board"></canvas></div>
      <aside id="hud" class="hud-panel" aria-live="polite"></aside>
    </section>
    <footer class="app-footer">
      <button id="reset-btn" type="button">Reset</button>
      <span class="hint">Arrow keys / WASD to move</span>
    </footer>
  </main>`;

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hud = document.getElementById('hud')!;
const renderer = new Renderer(canvas);
let state: GameState = createGame(demoLevel);
renderer.resize(state);

const DIRS: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
};

window.addEventListener('keydown', (e) => {
  const dir = DIRS[e.key];
  if (!dir) return;
  e.preventDefault();
  state = step(state, { type: 'move', dir });
});

document.getElementById('reset-btn')!.addEventListener('click', () => {
  state = createGame(demoLevel);
  renderer.resize(state);
});

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.status === 'playing') state = step(state, { type: 'tick', dt });
  renderer.draw(state, now);
  renderHud(state, hud);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
