import { describe, it, expect } from 'vitest';
import {
  createEditorLevel,
  applyTool,
  updateGear,
  updateTideGate,
  serializeLevel,
  parseLevel,
} from './editor';
import { validateLevel } from '../engine';

describe('editor logic', () => {
  it('creates a valid default level', () => {
    const lvl = createEditorLevel(6, 4);
    expect(validateLevel(lvl).ok).toBe(true);
  });

  it('places a wall and toggles it off', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 2, 1, 'wall');
    expect(lvl.tiles[1][2]).toBe('#');
    lvl = applyTool(lvl, 2, 1, 'wall');
    expect(lvl.tiles[1][2]).toBe('.');
  });

  it('places a gear and toggles it off', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 2, 1, 'gear');
    expect(lvl.gears).toHaveLength(1);
    expect(lvl.gears[0]).toMatchObject({ x: 2, y: 1 });
    lvl = applyTool(lvl, 2, 1, 'gear');
    expect(lvl.gears).toHaveLength(0);
  });

  it('places a tide gate and toggles it off', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 2, 1, 'tide');
    expect(lvl.tideGates).toHaveLength(1);
    lvl = applyTool(lvl, 2, 1, 'tide');
    expect(lvl.tideGates).toHaveLength(0);
  });

  it('gear and tide are mutually exclusive on a cell', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 2, 1, 'gear');
    lvl = applyTool(lvl, 2, 1, 'tide');
    expect(lvl.gears).toHaveLength(0);
    expect(lvl.tideGates).toHaveLength(1);
  });

  it('erase removes entity', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 2, 1, 'gear');
    lvl = applyTool(lvl, 2, 1, 'erase');
    expect(lvl.gears).toHaveLength(0);
  });

  it('start tool moves start tile', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 1, 1, 'start');
    expect(lvl.tiles[1][1]).toBe('S');
    let count = 0;
    for (const row of lvl.tiles) for (const c of row) if (c === 'S') count++;
    expect(count).toBe(1);
  });

  it('goal tool moves goal tile', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 3, 1, 'goal');
    expect(lvl.tiles[1][3]).toBe('G');
  });

  it('updateGear patches period/phase', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 2, 1, 'gear');
    lvl = updateGear(lvl, lvl.gears[0].id, { period: 3.5, phase: 0.2 });
    expect(lvl.gears[0].period).toBe(3.5);
    expect(lvl.gears[0].phase).toBe(0.2);
  });

  it('updateTideGate patches openFraction', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 2, 1, 'tide');
    lvl = updateTideGate(lvl, lvl.tideGates[0].id, { openFraction: 0.75 });
    expect(lvl.tideGates[0].openFraction).toBe(0.75);
  });

  it('serialize/parse round-trip', () => {
    let lvl = createEditorLevel(5, 3);
    lvl = applyTool(lvl, 2, 1, 'gear');
    const json = serializeLevel(lvl);
    const res = parseLevel(json);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.level).toEqual(lvl);
  });

  it('parseLevel rejects invalid JSON', () => {
    expect(parseLevel('not json').ok).toBe(false);
  });

  it('parseLevel rejects invalid level', () => {
    const res = parseLevel(JSON.stringify({ id: 'x' }));
    expect(res.ok).toBe(false);
  });
});

describe('downloadJson', () => {
  it('creates and clicks an anchor with the level id', async () => {
    const { downloadJson } = await import('./editorUI');
    const clicks: string[] = [];
    const created: { href: string; download: string }[] = [];
    const origDoc = globalThis.document;
    const origURL = globalThis.URL;
    const origSetTimeout = globalThis.setTimeout;
    const fakeAnchor = {
      href: '',
      download: '',
      click() {
        clicks.push(this.download);
      },
      remove() {},
    };
    (globalThis as unknown as Record<string, unknown>).document = {
      createElement: () => fakeAnchor,
      body: { appendChild: () => {} },
    };
    (globalThis as unknown as Record<string, unknown>).URL = {
      createObjectURL: () => 'blob:fake',
      revokeObjectURL: () => {},
    };
    (globalThis as unknown as Record<string, unknown>).setTimeout = (fn: () => void) => {
      fn();
      return 0;
    };
    try {
      downloadJson('{"id":"x"}', 'my-level');
      expect(clicks).toEqual(['my-level.json']);
      expect(created).toEqual([]);
    } finally {
      (globalThis as unknown as Record<string, unknown>).document = origDoc;
      (globalThis as unknown as Record<string, unknown>).URL = origURL;
      (globalThis as unknown as Record<string, unknown>).setTimeout = origSetTimeout;
    }
  });
});

describe('drag painting', () => {
  it('paints walls on and off consistently', async () => {
    const { paintCell, paintModeFor } = await import('./editor');
    let lvl = createEditorLevel(6, 4);
    expect(paintModeFor(lvl, 2, 1, 'wall')).toBe('on');
    lvl = paintCell(lvl, 2, 1, 'wall', 'on');
    lvl = paintCell(lvl, 3, 1, 'wall', 'on');
    expect(lvl.tiles[1][2]).toBe('#');
    expect(lvl.tiles[1][3]).toBe('#');
    lvl = paintCell(lvl, 2, 1, 'wall', 'off');
    expect(lvl.tiles[1][2]).toBe('.');
  });

  it('paints gears on and off without toggling', async () => {
    const { paintCell } = await import('./editor');
    let lvl = createEditorLevel(6, 4);
    lvl = paintCell(lvl, 2, 1, 'gear', 'on');
    lvl = paintCell(lvl, 2, 1, 'gear', 'on');
    expect(lvl.gears).toHaveLength(1);
    lvl = paintCell(lvl, 2, 1, 'gear', 'off');
    expect(lvl.gears).toHaveLength(0);
  });

  it('paintModeFor detects existing wall/gear/tide', async () => {
    const { paintModeFor, paintCell } = await import('./editor');
    let lvl = createEditorLevel(6, 4);
    lvl = paintCell(lvl, 2, 1, 'wall', 'on');
    expect(paintModeFor(lvl, 2, 1, 'wall')).toBe('off');
    lvl = paintCell(lvl, 3, 1, 'gear', 'on');
    expect(paintModeFor(lvl, 3, 1, 'gear')).toBe('off');
  });
});
