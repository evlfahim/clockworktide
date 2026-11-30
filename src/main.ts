import './style.css';
import { createGame, step, ENGINE_VERSION, type GameState, type Direction } from './engine';
import { Renderer, renderHud } from './ui/renderer';
import { loadBest, saveBest } from './ui/storage';
import { EditorUI } from './ui/editorUI';
import { LEVELS, getLevel } from './ui/levels';
import { renderLevelSelect } from './ui/levelSelect';
import { createSwipeHandler } from './ui/swipe';
import { loadA11y, saveA11y, applyA11y, effectiveReducedMotion, type A11yPrefs } from './ui/a11y';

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
      <div class="a11y-controls" role="group" aria-label="Accessibility">
        <button id="a11y-contrast" type="button" aria-pressed="false">High contrast</button>
        <button id="a11y-motion" type="button" aria-pressed="false">Reduced motion</button>
      </div>
    </header>
    <section id="game-view">
      <section id="level-select" aria-label="Level select"></section>
      <section id="game-shell-wrap" hidden>
        <div class="game-shell">
          <div class="canvas-wrap"><canvas id="game-canvas" aria-label="ClockworkTide game board"></canvas></div>
          <aside id="hud" class="hud-panel" aria-live="polite"></aside>
        </div>
        <div class="touch-pad" role="group" aria-label="Touch controls">
          <span></span><button data-dir="up" type="button" aria-label="Move up">▲</button><span></span>
          <button data-dir="left" type="button" aria-label="Move left">◀</button>
          <button data-dir="down" type="button" aria-label="Move down">▼</button>
          <button data-dir="right" type="button" aria-label="Move right">▶</button>
        </div>
        <footer class="app-footer">
          <button id="levels-btn" type="button">Levels</button>
          <button id="pause-btn" type="button">Pause</button>
          <button id="reset-btn" type="button">Reset</button>
          <span class="hint">Arrow keys / WASD to move · P / Space to pause · R to reset</span>
        </footer>
        <p id="best-line" class="best-line" aria-live="polite"></p>
      </section>
    </section>
    <section id="editor-view" hidden></section>
  </main>`;

const gameView = document.getElementById('game-view') as HTMLElement;
const editorView = document.getElementById('editor-view') as HTMLElement;
const levelSelectEl = document.getElementById('level-select') as HTMLElement;
const gameShellWrap = document.getElementById('game-shell-wrap') as HTMLElement;
let editor: EditorUI | null = null;

function setMode(mode: 'play' | 'editor') {
  const playBtn = document.getElementById('mode-play')!;
  const editorBtn = document.getElementById('mode-editor')!;
  playBtn.classList.toggle('active', mode === 'play');
  editorBtn.classList.toggle('active', mode === 'editor');
  if (mode === 'editor') {
    gameView.hidden = true;
    editorView.hidden = false;
    if (!editor) editor = new EditorUI(editorView, LEVELS[0]);
    if (editor)
      editor.setA11y({
        highContrast: a11y.highContrast,
        reducedMotion: effectiveReducedMotion(a11y),
      });
  } else {
    editorView.hidden = true;
    gameView.hidden = false;
    applyA11yPrefs();
    showLevelSelect();
  }
}
document.getElementById('mode-play')!.addEventListener('click', () => setMode('play'));
document.getElementById('mode-editor')!.addEventListener('click', () => setMode('editor'));

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hud = document.getElementById('hud')!;
const bestLine = document.getElementById('best-line')!;
const renderer = new Renderer(canvas);
let a11y: A11yPrefs = loadA11y();
function applyA11yPrefs() {
  const eff = { ...a11y, reducedMotion: effectiveReducedMotion(a11y) };
  applyA11y(a11y);
  renderer.setOptions({ highContrast: a11y.highContrast, reducedMotion: eff.reducedMotion });
  if (editor) editor.setA11y({ highContrast: a11y.highContrast, reducedMotion: eff.reducedMotion });
  const cBtn = document.getElementById('a11y-contrast')!;
  const mBtn = document.getElementById('a11y-motion')!;
  cBtn.setAttribute('aria-pressed', String(a11y.highContrast));
  mBtn.setAttribute('aria-pressed', String(a11y.reducedMotion));
  cBtn.classList.toggle('active', a11y.highContrast);
  mBtn.classList.toggle('active', a11y.reducedMotion);
}
document.getElementById('a11y-contrast')!.addEventListener('click', () => {
  a11y = { ...a11y, highContrast: !a11y.highContrast };
  saveA11y(a11y);
  applyA11yPrefs();
});
document.getElementById('a11y-motion')!.addEventListener('click', () => {
  a11y = { ...a11y, reducedMotion: !a11y.reducedMotion };
  saveA11y(a11y);
  applyA11yPrefs();
});
let levelIndex = 0;
let state: GameState = createGame(LEVELS[0]);
let paused = false;
let savedForWin = false;

function showLevelSelect() {
  gameShellWrap.hidden = true;
  levelSelectEl.hidden = false;
  renderLevelSelect(levelSelectEl, (i) => startLevel(i));
}

function startLevel(i: number) {
  levelIndex = i;
  state = createGame(getLevel(i));
  paused = false;
  savedForWin = false;
  renderer.resize(state);
  updatePauseBtn();
  refreshBestLine();
  levelSelectEl.hidden = true;
  gameShellWrap.hidden = false;
}

function refreshBestLine() {
  const best = loadBest(state.level.id);
  bestLine.textContent = best
    ? `Best: ${best.bestTime.toFixed(1)}s · ${'★'.repeat(best.bestStars)}${'☆'.repeat(3 - best.bestStars)} · ${best.plays} play${best.plays === 1 ? '' : 's'}`
    : 'No best time yet — win the level to record one.';
}

function reset() {
  state = createGame(getLevel(levelIndex));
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
  ArrowUp: 'up',
  w: 'up',
  W: 'up',
  ArrowDown: 'down',
  s: 'down',
  S: 'down',
  ArrowLeft: 'left',
  a: 'left',
  A: 'left',
  ArrowRight: 'right',
  d: 'right',
  D: 'right',
};

window.addEventListener('keydown', (e) => {
  if (levelSelectEl.hidden === false) return;
  if (e.key === ' ' || e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    e.preventDefault();
    paused = !paused;
    updatePauseBtn();
    return;
  }
  if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    reset();
    return;
  }
  const dir = DIRS[e.key];
  if (!dir) return;
  e.preventDefault();
  move(dir);
});

const swipe = createSwipeHandler((dir) => move(dir));
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture?.(e.pointerId);
  swipe.onPointerDown(e.clientX, e.clientY);
});
canvas.addEventListener('pointerup', (e) => {
  swipe.onPointerUp(e.clientX, e.clientY);
});
canvas.addEventListener('pointercancel', () => swipe.onPointerCancel());
canvas.addEventListener('pointerleave', () => swipe.onPointerCancel());

document.querySelectorAll<HTMLButtonElement>('.touch-pad button[data-dir]').forEach((btn) => {
  btn.addEventListener('click', () => move(btn.dataset.dir as Direction));
});

document.getElementById('pause-btn')!.addEventListener('click', () => {
  paused = !paused;
  updatePauseBtn();
});
document.getElementById('reset-btn')!.addEventListener('click', reset);
document.getElementById('levels-btn')!.addEventListener('click', showLevelSelect);

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!paused && state.status === 'playing' && levelSelectEl.hidden) {
    state = step(state, { type: 'tick', dt });
  }
  if (state.status === 'won' && !savedForWin) {
    savedForWin = true;
    saveBest(state);
    refreshBestLine();
  }
  if (!gameShellWrap.hidden) {
    renderer.draw(state, now);
    renderHud(state, hud);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

applyA11yPrefs();
showLevelSelect();
