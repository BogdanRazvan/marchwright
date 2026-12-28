import { describe, expect, it } from 'vitest';
import { newRun } from '../src/core/run/run';
import type { OwnedUnit, RunState } from '../src/core/run/types';
import { useGame } from '../src/ui/store';
import { ctx } from './helpers';

/** A run standing at a prisoner, in the store. */
function atPrisoner(gold: number): void {
  const s0 = newRun(ctx, 11);
  const node = s0.map.start[0]!;
  const squire: OwnedUnit = {
    uid: 1,
    def: 'squire',
    items: [],
    bonus: {},
    slot: { kind: 'board', x: 3, y: 6 },
  };
  const run: RunState = {
    ...s0,
    gold,
    units: [squire],
    nextUid: 2,
    recruitRow: null,
    path: [node],
    phase: {
      kind: 'event',
      node,
      event: 'place_prisoner',
      chosen: null,
      rolled: { kind: 'prisoner', unit: 'ofuda_scribe', guards: 'templars' },
    },
  };
  useGame.setState({ run, practice: true, practiceNode: null, practiceFight: false, toast: null });
}

describe('a settled prisoner', () => {
  it('goes back to the map with a toast, no result card', () => {
    atPrisoner(30);
    expect(useGame.getState().dispatch({ type: 'eventChoose', index: 1 })).toBe(true);
    const { run, toast } = useGame.getState();
    expect(run?.phase.kind).toBe('map');
    expect(run?.units.some((u) => u.def === 'ofuda_scribe')).toBe(true);
    expect(toast).toBe('The Ofuda Scribe joins you');
  });

  it('says nothing after Leave', () => {
    atPrisoner(0);
    useGame.getState().dispatch({ type: 'eventChoose', index: 3 });
    expect(useGame.getState().run?.phase.kind).toBe('map');
    expect(useGame.getState().toast).toBeNull();
  });

  it('tells a won fight from a lost one', async () => {
    for (const won of [true, false]) {
      // What is said in one moment shares a toast: these are two.
      await Promise.resolve();
      atPrisoner(0);
      const d = useGame.getState().dispatch;
      d({ type: 'eventChoose', index: 2 });
      const run = useGame.getState().run!;
      if (run.phase.kind !== 'prepare') throw new Error('expected the prepare screen');
      const cell = { x: 3, y: 1 };
      useGame.setState({
        run: {
          ...run,
          units: [{ ...run.units[0]!, def: won ? 'ashen_marshal' : 'squire' }],
          phase: { ...run.phase, enemy: [{ def: won ? 'squire' : 'ashen_marshal', items: [], cell }] },
        },
      });
      d({ type: 'startBattle' });
      d({ type: 'finishBattle' });
      expect(useGame.getState().run?.phase.kind).toBe('map');
      expect(useGame.getState().toast).toBe(
        won ? 'The Ofuda Scribe joins you' : 'The guards hold. The Ofuda Scribe stays caged',
      );
    }
  });
});
