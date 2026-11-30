import './style.css';
import { createGame, step, ENGINE_VERSION, type GameState, type Direction } from './engine';
import { Renderer, renderHud } from './ui/renderer';
import { demoLevel } from './ui/demoLevel';
import { loadBest, saveBest } from './ui/storage';
import { EditorUI } from './ui/editorUI';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <main class="app">
    <header class="app-header">
      <h1>ClockworkTide</h1>
      <p class="subtitle">Gears and tide cycles drive movement · engine v${ENGINE_VERSION}</p>
      <nav class="mode-nav" aria-label="Mode">
        <button id="mode-play" type="button" class="active">Play</button>
        <button id="mode-editor" type="button">Level Editor</button>
      </nav>
    </header>
    <section id="game-view">
    <section class="game-shell">
      <div class="canvas-wrap"><canvas id="game-canvas" aria-label="ClockworkTide game board"></canvas></div>
      <aside id="hud" class="hud-panel" aria-live="polite"></aside>
    </section>
    <div class="touch-pad" role="group" aria-label="Touch controls">
      <span></span><button data-dir="up" type="button" aria-label="Move up">▲</button><span></span>
      <button data-dir="left" type="button" aria-label="Move left">◀</button>
      <button data-dir="down" type="button" aria-label="Move down">▼</button>
      <button data-dir="right" type="button" aria-label="Move right">▶</button>
    </div>
    <footer class="app-footer">
      <button id="pause-btn" type="button">Pause</button>
      <button id="reset-btn" type="button">Reset</button>
      <span class="hint">Arrow keys / WASD to move · Space to pause</span>
    </footer>
    <p id="best-line" class="best-line" aria-live="polite"></p>
    </section>
    <section id="editor-view" hidden></section>
  </main>`;

const gameView = document.getElementById('game-view') as HTMLElement;
const editorView = document.getElementById('editor-view') as HTMLElement;
let editor: EditorUI | null = null;

function setMode(mode: 'play' | 'editor') {
  const playBtn = document.getElementById('mode-play')!;
  const editorBtn = document.getElementById('mode-editor')!;
  playBtn.classList.toggle('active', mode === 'play');
  editorBtn.classList.toggle('active', mode === 'editor');
  if (mode === 'editor') {
    gameView.hidden = true;
    editorView.hidden = false;
    if (!editor) editor = new EditorUI(editorView, demoLevel);
  } else {
    editorView.hidden = true;
    gameView.hidden = false;
  }
}
document.getElementById('mode-play')!.addEventListener('click', () => setMode('play'));
document.getElementById('mode-editor')!.addEventListener('click', () => setMode('editor'));

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hud = document.getElementById('hud')!;
const bestLine = document.getElementById('best-line')!;
const renderer = new Renderer(canvas);
let state: GameState = createGame(demoLevel);
let paused = false;
let savedForWin = false;
renderer.resize(state);

function refreshBestLine() {
  const best = loadBest(demoLevel.id);
  bestLine.textContent = best
    ? `Best: ${best.bestTime.toFixed(1)}s · ${'★'.repeat(best.bestStars)}${'☆'.repeat(3 - best.bestStars)} · ${best.plays} play${best.plays === 1 ? '' : 's'}`
    : 'No best time yet — win the level to record one.';
}

function reset() {
  state = createGame(demoLevel);
  paused = false;
  savedForWin = false;
  renderer.resize(state);
  updatePauseBtn();
  refreshBestLine();
}

function updatePauseBtn() {
  document.getElementById('pause-btn')!.textContent = paused ? 'Resume' : 'Pause';
}

function move(dir: Direction) {
  if (paused || state.status !== 'playing') return;
  state = step(state, { type: 'move', dir });
}

const DIRS: Record<string, Direction> = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
};

window.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Escape') {
    e.preventDefault();
    paused = !paused;
    updatePauseBtn();
    return;
  }
  const dir = DIRS[e.key];
  if (!dir) return;
  e.preventDefault();
  move(dir);
});

document.querySelectorAll<HTMLButtonElement>('.touch-pad button[data-dir]').forEach((btn) => {
  btn.addEventListener('click', () => move(btn.dataset.dir as Direction));
});

document.getElementById('pause-btn')!.addEventListener('click', () => {
  paused = !paused;
  updatePauseBtn();
});
document.getElementById('reset-btn')!.addEventListener('click', reset);

refreshBestLine();

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!paused && state.status === 'playing') state = step(state, { type: 'tick', dt });
  if (state.status === 'won' && !savedForWin) {
    savedForWin = true;
    saveBest(state);
    refreshBestLine();
  }
  renderer.draw(state, now);
  renderHud(state, hud);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
