// Level editor UI: grid painter, entity placement, live preview, JSON export/import.
import { createGame, step, type GameState, type LevelDef } from '../engine';
import { validateLevel } from '../engine';
import { Renderer } from './renderer';
import {
  createEditorLevel,
  updateGear,
  updateTideGate,
  serializeLevel,
  parseLevel,
  paintCell,
  paintModeFor,
  EDITOR_TOOLS,
  type EditorTool,
} from './editor';

export function downloadJson(json: string, id: string): void {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${id}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export class EditorUI {
  private root: HTMLElement;
  private level: LevelDef;
  private tool: EditorTool = 'wall';
  private selectedId: string | null = null;
  private canvas: HTMLCanvasElement;
  private previewCanvas: HTMLCanvasElement;
  private renderer: Renderer;
  private previewRenderer: Renderer;
  private previewState: GameState;
  private raf = 0;
  private lastSig = '';
  private last = 0;
  private paused = false;
  private statusEl: HTMLElement;
  private jsonEl: HTMLTextAreaElement;
  private importEl: HTMLTextAreaElement;
  private importStatusEl: HTMLElement;
  private propsEl: HTMLElement;
  private validationEl: HTMLElement;

  constructor(root: HTMLElement, initial?: LevelDef) {
    this.root = root;
    this.level = initial ? JSON.parse(JSON.stringify(initial)) : createEditorLevel();
    this.previewState = createGame(this.level);
    this.renderer = new Renderer(document.createElement('canvas'));
    this.previewRenderer = new Renderer(document.createElement('canvas'), { cellSize: 40 });

    root.innerHTML = `
      <div class="editor">
        <div class="editor-toolbar">
          <div class="editor-tools" role="group" aria-label="Tools"></div>
          <div class="editor-meta">
            <label>Name <input id="ed-name" type="text" /></label>
            <label>ID <input id="ed-id" type="text" /></label>
            <label>Countdown <input id="ed-countdown" type="number" min="1" step="1" /></label>
            <label>Par <input id="ed-par" type="number" min="1" step="1" /></label>
          </div>
        </div>
        <div class="editor-body">
          <div class="editor-left">
            <div class="editor-canvas-wrap"><canvas id="ed-canvas" aria-label="Level editor grid"></canvas></div>
            <div class="editor-validation" id="ed-validation" aria-live="polite"></div>
          </div>
          <aside class="editor-side">
            <h3>Preview</h3>
            <div class="editor-preview-wrap"><canvas id="ed-preview" aria-label="Level preview"></canvas></div>
            <div class="editor-preview-controls">
              <button id="ed-pause" type="button">Pause</button>
              <button id="ed-reset" type="button">Reset</button>
            </div>
            <h3>Properties</h3>
            <div id="ed-props" class="editor-props"><p class="muted">Click a gear or tide gate to edit it.</p></div>
            <h3>Export</h3>
            <textarea id="ed-json" class="editor-json" rows="10" readonly></textarea>
            <div class="editor-export-actions">
              <button id="ed-copy" type="button">Copy JSON</button>
              <button id="ed-download" type="button">Download JSON</button>
            </div>
            <h3>Import</h3>
            <textarea id="ed-import" class="editor-json" rows="6" placeholder="Paste level JSON here"></textarea>
            <button id="ed-load" type="button">Load level</button>
            <p id="ed-import-status" class="muted" aria-live="polite"></p>
          </aside>
        </div>
      </div>`;

    this.canvas = root.querySelector('#ed-canvas') as HTMLCanvasElement;
    this.previewCanvas = root.querySelector('#ed-preview') as HTMLCanvasElement;
    this.statusEl = root.querySelector('#ed-validation') as HTMLElement;
    this.jsonEl = root.querySelector('#ed-json') as HTMLTextAreaElement;
    this.importEl = root.querySelector('#ed-import') as HTMLTextAreaElement;
    this.importStatusEl = root.querySelector('#ed-import-status') as HTMLElement;
    this.propsEl = root.querySelector('#ed-props') as HTMLElement;
    this.validationEl = this.statusEl;

    this.renderer = new Renderer(this.canvas, { cellSize: 48 });
    this.previewRenderer = new Renderer(this.previewCanvas, { cellSize: 40 });

    this.buildToolbar();
    this.bindMeta();
    this.bindCanvas();
    this.bindPreview();
    this.bindImportExport();
    this.refresh();
    this.startPreview();
  }

  private buildToolbar() {
    const tools = this.root.querySelector('.editor-tools')!;
    const labels: Record<EditorTool, string> = {
      wall: 'Wall',
      start: 'Start',
      goal: 'Goal',
      gear: 'Gear',
      tide: 'Tide',
      erase: 'Erase',
    };
    for (const t of EDITOR_TOOLS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = labels[t];
      btn.dataset.tool = t;
      btn.className = t === this.tool ? 'active' : '';
      btn.addEventListener('click', () => {
        this.tool = t;
        this.selectedId = null;
        tools
          .querySelectorAll('button')
          .forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
        this.refreshProps();
      });
      tools.appendChild(btn);
    }
  }

  private bindMeta() {
    const name = this.root.querySelector<HTMLInputElement>('#ed-name')!;
    const id = this.root.querySelector<HTMLInputElement>('#ed-id')!;
    const cd = this.root.querySelector<HTMLInputElement>('#ed-countdown')!;
    const par = this.root.querySelector<HTMLInputElement>('#ed-par')!;
    name.value = this.level.name;
    id.value = this.level.id;
    cd.value = String(this.level.countdown);
    par.value = String(this.level.parTime);
    name.addEventListener('input', () => {
      this.level.name = name.value;
      this.refresh();
    });
    id.addEventListener('input', () => {
      this.level.id = id.value;
      this.refresh();
    });
    cd.addEventListener('input', () => {
      const v = Number(cd.value);
      if (v > 0) {
        this.level.countdown = v;
        this.refresh();
      }
    });
    par.addEventListener('input', () => {
      const v = Number(par.value);
      if (v > 0) {
        this.level.parTime = v;
        this.refresh();
      }
    });
  }

  private bindCanvas() {
    let painting = false;
    let paintMode: 'on' | 'off' = 'on';
    let lastCell = '';

    const cellFromEvent = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = Math.floor((e.clientX - rect.left) / (rect.width / this.level.width));
      const y = Math.floor((e.clientY - rect.top) / (rect.height / this.level.height));
      if (x < 0 || y < 0 || x >= this.level.width || y >= this.level.height) return null;
      return { x, y };
    };

    const applyAt = (x: number, y: number, mode: 'on' | 'off') => {
      this.level = paintCell(this.level, x, y, this.tool, mode);
      const g = this.level.gears.find((g) => g.x === x && g.y === y);
      const t = this.level.tideGates.find((t) => t.x === x && t.y === y);
      this.selectedId = g?.id ?? t?.id ?? null;
      this.refresh();
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      const cell = cellFromEvent(e);
      if (!cell) return;
      e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId);
      painting = true;
      paintMode = paintModeFor(this.level, cell.x, cell.y, this.tool);
      lastCell = `${cell.x},${cell.y}`;
      applyAt(cell.x, cell.y, paintMode);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!painting) return;
      const cell = cellFromEvent(e);
      if (!cell) return;
      const key = `${cell.x},${cell.y}`;
      if (key === lastCell) return;
      lastCell = key;
      applyAt(cell.x, cell.y, paintMode);
    });
    const stop = () => {
      painting = false;
    };
    this.canvas.addEventListener('pointerup', stop);
    this.canvas.addEventListener('pointercancel', stop);
    this.canvas.addEventListener('pointerleave', stop);
  }

  private bindPreview() {
    this.root.querySelector('#ed-pause')!.addEventListener('click', () => {
      this.paused = !this.paused;
      (this.root.querySelector('#ed-pause') as HTMLButtonElement).textContent = this.paused
        ? 'Resume'
        : 'Pause';
    });
    this.root.querySelector('#ed-reset')!.addEventListener('click', () => {
      this.previewState = createGame(this.level);
      this.paused = false;
      (this.root.querySelector('#ed-pause') as HTMLButtonElement).textContent = 'Pause';
    });
  }

  private bindImportExport() {
    this.root.querySelector('#ed-copy')!.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(this.jsonEl.value);
      } catch {
        /* ignore */
      }
    });
    this.root.querySelector('#ed-download')!.addEventListener('click', () => {
      downloadJson(this.jsonEl.value, this.level.id || 'level');
    });
    this.root.querySelector('#ed-load')!.addEventListener('click', () => {
      const res = parseLevel(this.importEl.value);
      if (res.ok !== true) {
        this.importStatusEl.textContent = 'Invalid: ' + res.errors.slice(0, 5).join('; ');
        this.importStatusEl.className = 'muted error';
        return;
      }
      this.level = res.level;
      this.selectedId = null;
      this.previewState = createGame(this.level);
      this.importStatusEl.textContent = 'Loaded.';
      this.importStatusEl.className = 'muted ok';
      this.refresh();
      this.bindMeta();
    });
  }

  private refresh() {
    // keep preview state in sync if level changed structurally
    const valid = validateLevel(this.level);
    this.validationEl.textContent = valid.ok
      ? 'Valid level'
      : 'Errors: ' + valid.errors.slice(0, 6).join('; ');
    this.validationEl.className = 'editor-validation ' + (valid.ok ? 'ok' : 'error');
    this.jsonEl.value = serializeLevel(this.level);
    // refresh meta inputs
    const name = this.root.querySelector<HTMLInputElement>('#ed-name')!;
    const id = this.root.querySelector<HTMLInputElement>('#ed-id')!;
    const cd = this.root.querySelector<HTMLInputElement>('#ed-countdown')!;
    const par = this.root.querySelector<HTMLInputElement>('#ed-par')!;
    if (document.activeElement !== name) name.value = this.level.name;
    if (document.activeElement !== id) id.value = this.level.id;
    if (document.activeElement !== cd) cd.value = String(this.level.countdown);
    if (document.activeElement !== par) par.value = String(this.level.parTime);
    this.renderer.resize(this.previewState);
    this.previewRenderer.resize(this.previewState);
    this.refreshProps();
  }

  private refreshProps() {
    const gear = this.level.gears.find((g) => g.id === this.selectedId);
    const gate = this.level.tideGates.find((g) => g.id === this.selectedId);
    if (!gear && !gate) {
      this.propsEl.innerHTML = '<p class="muted">Click a gear or tide gate to edit it.</p>';
      return;
    }
    if (gear) {
      this.propsEl.innerHTML = `
        <div class="prop-row"><label>Period <input id="prop-period" type="number" min="0.1" step="0.1" value="${gear.period}" /></label></div>
        <div class="prop-row"><label>Phase <input id="prop-phase" type="range" min="0" max="0.99" step="0.01" value="${gear.phase ?? 0}" /></label></div>
        <p class="muted">Gear ${gear.id} at (${gear.x}, ${gear.y})</p>`;
      this.propsEl
        .querySelector<HTMLInputElement>('#prop-period')!
        .addEventListener('input', (e) => {
          const v = Number((e.target as HTMLInputElement).value);
          if (v > 0) {
            this.level = updateGear(this.level, gear.id, { period: v });
            this.refresh();
          }
        });
      this.propsEl
        .querySelector<HTMLInputElement>('#prop-phase')!
        .addEventListener('input', (e) => {
          const v = Number((e.target as HTMLInputElement).value);
          this.level = updateGear(this.level, gear.id, { phase: v });
          this.refresh();
        });
      return;
    }
    const g = gate!;
    this.propsEl.innerHTML = `
      <div class="prop-row"><label>Period <input id="prop-period" type="number" min="0.1" step="0.1" value="${g.period}" /></label></div>
      <div class="prop-row"><label>Phase <input id="prop-phase" type="range" min="0" max="0.99" step="0.01" value="${g.phase ?? 0}" /></label></div>
      <div class="prop-row"><label>Open % <input id="prop-open" type="range" min="0.05" max="1" step="0.05" value="${g.openFraction ?? 0.5}" /></label></div>
      <p class="muted">Tide ${g.id} at (${g.x}, ${g.y})</p>`;
    this.propsEl.querySelector<HTMLInputElement>('#prop-period')!.addEventListener('input', (e) => {
      const v = Number((e.target as HTMLInputElement).value);
      if (v > 0) {
        this.level = updateTideGate(this.level, g.id, { period: v });
        this.refresh();
      }
    });
    this.propsEl.querySelector<HTMLInputElement>('#prop-phase')!.addEventListener('input', (e) => {
      const v = Number((e.target as HTMLInputElement).value);
      this.level = updateTideGate(this.level, g.id, { phase: v });
      this.refresh();
    });
    this.propsEl.querySelector<HTMLInputElement>('#prop-open')!.addEventListener('input', (e) => {
      const v = Number((e.target as HTMLInputElement).value);
      this.level = updateTideGate(this.level, g.id, { openFraction: v });
      this.refresh();
    });
  }

  private startPreview() {
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
      this.last = now;
      // keep preview state in sync with level edits (structural changes only)
      const sig = JSON.stringify({
        tiles: this.level.tiles,
        gears: this.level.gears,
        tideGates: this.level.tideGates,
        countdown: this.level.countdown,
      });
      if (this.lastSig !== sig) {
        this.lastSig = sig;
        this.previewState = createGame(this.level);
      }
      if (!this.paused && this.previewState.status === 'playing') {
        this.previewState = step(this.previewState, { type: 'tick', dt });
      }
      this.renderer.draw(this.previewState, now);
      this.previewRenderer.draw(this.previewState, now);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  setA11y(prefs: { highContrast: boolean; reducedMotion: boolean }) {
    this.renderer.setOptions({
      highContrast: prefs.highContrast,
      reducedMotion: prefs.reducedMotion,
    });
    this.previewRenderer.setOptions({
      highContrast: prefs.highContrast,
      reducedMotion: prefs.reducedMotion,
    });
  }

  destroy() {
    cancelAnimationFrame(this.raf);
  }
}
