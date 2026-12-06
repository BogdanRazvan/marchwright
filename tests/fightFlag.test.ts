import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MeterRow } from '../src/core';
import { GRAPHICS } from '../src/render3d/graphics';
import { CLASH_MS, HANDOFF_MS, fightWithClash } from '../src/ui/fightHandoff';
import { dealtOf, meterLines } from '../src/ui/meterLines';
import { useGame } from '../src/ui/store';

/** A meter row for the board tests. */
const row = (uid: number, def: string, physical: number, summoned = false, magic = 0): MeterRow =>
  ({
    uid,
    def,
    summoned,
    attack: physical,
    ability: magic,
    taken: 10,
    healed: 2,
    crits: 0,
    byType: { physical, magic, true: 0 },
  });
const look = (r: MeterRow) => ({ name: String(r.def), color: r.summoned ? '#111' : '#999' });

describe('damage board lines (spec 0073)', () => {
  it('folds two or more summons into one line that sums them', () => {
    const rows = [row(1, 'deadeye', 100), row(2, 'turret', 30, true, 10), row(3, 'turret', 20, true)];
    const lines = meterLines(rows, look, false);
    expect(lines.map((l) => l.name)).toEqual(['deadeye', 'Summons ×2']);
    const folded = lines[1];
    expect(folded?.count).toBe(2);
    expect(folded?.byType).toEqual({ physical: 50, magic: 10, true: 0 });
    expect(folded?.taken).toBe(20);
    expect(folded?.healed).toBe(4);
    expect(folded?.color).toBe('#111');
  });

  it('keeps a single summon, or every summon when shown, on its own line', () => {
    expect(meterLines([row(1, 'a', 5), row(2, 'turret', 9, true)], look, false)).toHaveLength(2);
    const shown = meterLines([row(1, 'a', 5), row(2, 't', 9, true), row(3, 't', 1, true)], look, true);
    expect(shown.map((l) => l.key)).toEqual(['1', '2', '3']);
  });

  it('sorts the folded line by its total, after a unit on a tie', () => {
    const lines = meterLines([row(1, 'a', 40), row(2, 't', 30, true), row(3, 't', 10, true)], look, false);
    expect(lines.map((l) => l.name)).toEqual(['a', 'Summons ×2']);
    const up = meterLines([row(1, 'a', 20), row(2, 't', 30, true), row(3, 't', 10, true)], look, false);
    expect(up.map((l) => l.name)).toEqual(['Summons ×2', 'a']);
    expect(dealtOf(up[0]?.byType ?? { physical: 0, magic: 0, true: 0 })).toBe(40);
  });
});

describe('the Fight flag clash (spec 0074)', () => {
  const classes = new Set<string>();
  const dispatch = vi.fn();
  const real = useGame.getState();

  beforeEach(() => {
    vi.useFakeTimers();
    classes.clear();
    dispatch.mockClear();
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', {
      documentElement: {
        classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
        style: { setProperty: () => undefined },
      },
    });
    useGame.setState({
      run: { phase: { kind: 'prepare' } } as never,
      overlay: null,
      pendingFuse: null,
      dispatch,
    });
  });

  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    GRAPHICS.reduceMotion = false;
    useGame.setState(real, true);
  });

  it('clashes first, then starts the fight once, however often it is pressed', () => {
    fightWithClash();
    fightWithClash();
    expect(classes.has('clashing')).toBe(true);
    expect(dispatch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(CLASH_MS + HANDOFF_MS);
    expect(classes.has('clashing')).toBe(false);
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith({ type: 'startBattle' });
  });

  it('does not start the fight when an overlay opens during the clash', () => {
    fightWithClash();
    useGame.setState({ overlay: 'menu' as never });
    vi.advanceTimersByTime(CLASH_MS + HANDOFF_MS);
    expect(classes.has('clashing')).toBe(false);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('does nothing while a fuse choice is open', () => {
    useGame.setState({ pendingFuse: {} as never });
    fightWithClash();
    vi.advanceTimersByTime(CLASH_MS + HANDOFF_MS);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('skips the clash and the slide with reduced motion', () => {
    GRAPHICS.reduceMotion = true;
    fightWithClash();
    expect(classes.has('clashing')).toBe(false);
    expect(dispatch).toHaveBeenCalledTimes(1);
  });
});
