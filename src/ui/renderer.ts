// Canvas renderer for ClockworkTide.
import {
  isGearActive,
  isGateOpen,
  gearPhase,
  tideFraction,
  remainingTime,
  type GameState,
} from '../engine';
import { computeScore } from './score';

export interface RenderOptions {
  cellSize?: number;
  highContrast?: boolean;
  reducedMotion?: boolean;
}

const THEME = {
  normal: {
    bg: '#101418',
    tile: '#1b232c',
    wall: '#3a4654',
    start: '#2c4a3a',
    goal: '#4a3a2c',
    player: '#ffd166',
    gear: '#8ecae6',
    gearInactive: '#3d5a6b',
    gateOpen: '#48cae4',
    gateClosed: '#1d3557',
    tide: 'rgba(72, 202, 228, 0.35)',
    text: '#e8e4d8',
  },
  contrast: {
    bg: '#000000',
    tile: '#1a1a1a',
    wall: '#ffffff',
    start: '#00ff88',
    goal: '#ffaa00',
    player: '#ffff00',
    gear: '#00ffff',
    gearInactive: '#555555',
    gateOpen: '#00ffff',
    gateClosed: '#222222',
    tide: 'rgba(0, 255, 255, 0.45)',
    text: '#ffffff',
  },
};

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cellSize: number;
  private opts: Required<RenderOptions>;

  constructor(canvas: HTMLCanvasElement, opts: RenderOptions = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2d context unavailable');
    this.ctx = ctx;
    this.opts = {
      cellSize: opts.cellSize ?? 56,
      highContrast: opts.highContrast ?? false,
      reducedMotion: opts.reducedMotion ?? false,
    };
    this.cellSize = this.opts.cellSize;
  }

  setOptions(opts: RenderOptions) {
    this.opts = { ...this.opts, ...opts };
    this.cellSize = this.opts.cellSize;
  }

  resize(state: GameState) {
    const dpr = window.devicePixelRatio || 1;
    const w = state.level.width * this.cellSize;
    const h = state.level.height * this.cellSize;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  draw(state: GameState, nowMs: number) {
    const { level } = state;
    const theme = this.opts.highContrast ? THEME.contrast : THEME.normal;
    const cs = this.cellSize;
    const ctx = this.ctx;
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, level.width * cs, level.height * cs);

    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        const cell = level.tiles[y][x];
        const px = x * cs,
          py = y * cs;
        ctx.fillStyle =
          cell === '#'
            ? theme.wall
            : cell === 'S'
              ? theme.start
              : cell === 'G'
                ? theme.goal
                : theme.tile;
        ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
        if (cell === 'G') this.drawGoal(px, py, cs, theme);
        if (cell === 'S') this.drawStart(px, py, cs, theme);
      }
    }

    // tide overlay on gates
    for (const gate of level.tideGates) {
      const open = isGateOpen(gate, state.elapsed);
      const frac = tideFraction(gate, state.elapsed);
      const px = gate.x * cs,
        py = gate.y * cs;
      const waterH = open ? cs * (0.35 + 0.3 * Math.sin(frac * Math.PI * 2)) : cs * 0.9;
      ctx.fillStyle = open ? theme.tide : 'rgba(0,0,0,0.35)';
      ctx.fillRect(px + 2, py + cs - waterH, cs - 4, waterH - 2);
      ctx.fillStyle = open ? theme.gateOpen : theme.gateClosed;
      ctx.fillRect(px + 2, py + 2, cs - 4, 4);
      ctx.strokeStyle = theme.text;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 2.5, py + 2.5, cs - 5, cs - 5);
    }

    // gears
    for (const gear of level.gears) {
      const active = isGearActive(gear, state.elapsed);
      const phase = gearPhase(gear, state.elapsed);
      const angle = this.opts.reducedMotion
        ? phase * Math.PI * 2
        : (nowMs / 1000 / gear.period) * Math.PI * 2;
      this.drawGear(gear.x * cs + cs / 2, gear.y * cs + cs / 2, cs * 0.32, angle, active, theme);
    }

    // player
    const px = state.player.x * cs + cs / 2;
    const py = state.player.y * cs + cs / 2;
    ctx.fillStyle = theme.player;
    ctx.beginPath();
    ctx.arc(px, py, cs * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = theme.bg;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  private drawGear(
    cx: number,
    cy: number,
    r: number,
    angle: number,
    active: boolean,
    theme: typeof THEME.normal,
  ) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = active ? theme.gear : theme.gearInactive;
    const teeth = 8;
    for (let i = 0; i < teeth; i++) {
      ctx.save();
      ctx.rotate((i / teeth) * Math.PI * 2);
      ctx.fillRect(r * 0.75, -r * 0.16, r * 0.45, r * 0.32);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.bg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawGoal(px: number, py: number, cs: number, theme: typeof THEME.normal) {
    const ctx = this.ctx;
    ctx.strokeStyle = theme.text;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + cs / 2, py + cs / 2, cs * 0.22, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawStart(px: number, py: number, cs: number, theme: typeof THEME.normal) {
    const ctx = this.ctx;
    ctx.strokeStyle = theme.text;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + cs * 0.3, py + cs * 0.3, cs * 0.4, cs * 0.4);
  }
}

export function renderHud(state: GameState, container: HTMLElement) {
  const score = computeScore(state);
  const remaining = remainingTime(state);
  const pct = Math.max(0, Math.min(1, remaining / state.level.countdown));
  container.innerHTML = `
    <div class="hud">
      <div class="hud-row">
        <span class="hud-label">Time</span>
        <span class="hud-value ${remaining < 5 ? 'danger' : ''}">${remaining.toFixed(1)}s</span>
      </div>
      <div class="hud-bar"><div class="hud-bar-fill" style="width:${(pct * 100).toFixed(1)}%"></div></div>
      <div class="hud-row"><span class="hud-label">Moves</span><span class="hud-value">${state.moves}</span></div>
      <div class="hud-row"><span class="hud-label">Score</span><span class="hud-value">${score.total}</span></div>
      <div class="hud-row"><span class="hud-label">Stars</span><span class="hud-value">${'★'.repeat(score.stars)}${'☆'.repeat(3 - score.stars)}</span></div>
      <div class="hud-row"><span class="hud-label">Status</span><span class="hud-value">${state.status.toUpperCase()}</span></div>
    </div>`;
}
