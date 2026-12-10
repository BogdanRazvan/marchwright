import { describe, expect, it } from 'vitest';
import { newRun } from '../src/core/run/run';
import type { OwnedUnit, RunState } from '../src/core/run/types';
import { useGame } from '../src/ui/store';
import { ctx } from './helpers';

const unit = (uid: number, x: number): OwnedUnit => ({
  uid,
  def: 'squire',
  items: [],
  bonus: {},
  slot: { kind: 'board', x, y: 6 },
});

/** A run standing at a quest board, in the store. */
function atQuests(): void {
  const s0 = newRun(ctx, 11);
  const node = s0.map.start[0]!;
  const run: RunState = {
    ...s0,
    gold: 30,
    units: [unit(1, 3), unit(2, 4)],
    nextUid: 3,
    recruitRow: null,
    path: [node],
    phase: {
      kind: 'event',
      node,
      event: 'place_quest',
      chosen: null,
      rolled: { kind: 'quests', quests: ['carry_tribute', 'train_masters'] },
    },
  };
  useGame.setState({ run, practice: true, practiceNode: null, practiceFight: false, toast: null });
}

describe('a settled quest board', () => {
  it('goes straight back to the map, no result card', () => {
    atQuests();
    expect(useGame.getState().dispatch({ type: 'eventChoose', index: 0, uid: 2 })).toBe(true);
    const { run } = useGame.getState();
    expect(run?.phase.kind).toBe('map');
    expect(run?.away?.unit.uid).toBe(2);
    expect(run?.gold).toBe(24);
  });

  it('does the same after Leave', () => {
    atQuests();
    useGame.getState().dispatch({ type: 'eventChoose', index: 2 });
    expect(useGame.getState().run?.phase.kind).toBe('map');
    expect(useGame.getState().run?.away).toBeNull();
  });
});
