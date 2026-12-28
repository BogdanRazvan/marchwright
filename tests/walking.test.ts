import { describe, expect, it } from 'vitest';
import { simulate } from '../src/core/battle/simulate';
import type { BattleResult } from '../src/core/battle/types';
import type { Cell } from '../src/core/ids';
import { createRng } from '../src/core/rng';
import { autoPlace } from '../src/core/run/enemies';
import { createGameCtx } from '../src/content';
import { battle, eventsOf, setup, uidOf } from './helpers';

const real = createGameCtx();
const still = { bonus: { flat: { moveSpeed: -99, maxHp: 90000 } } };
const straight = (a: Cell, b: Cell): boolean => a.x === b.x || a.y === b.y;

/** Where every living unit stands, replayed from the events, handing each move and who stood where before it. */
function replay(
  r: BattleResult,
  onMove: (e: { uid: number; from: Cell; to: Cell }, at: Map<number, Cell>) => void,
): void {
  const at = new Map<number, Cell>();
  for (const e of r.events) {
    if (e.type === 'unitSpawned') at.set(e.uid, e.cell);
    else if (e.type === 'unitDied') at.delete(e.uid);
    else if (e.type === 'unitMoved') {
      // Leaps, hops and pushes are not walking.
      if (!e.leap && !e.forced) onMove(e, at);
      at.set(e.uid, e.to);
    }
  }
}

describe('walking', () => {
  it('goes one cell at a time, up, down, left or right, never at a slant', () => {
    const r = battle([setup('t_mover', 0, 7)], [setup('t_dummy', 6, 1, still)]);
    const steps = eventsOf(r, 'unitMoved').filter((e) => e.uid === uidOf(r, 't_mover'));
    // From 0,7 to a cell beside 6,1 (corners count): five columns and five rows.
    expect(steps).toHaveLength(10);
    for (const s of steps) expect(Math.abs(s.to.x - s.from.x) + Math.abs(s.to.y - s.from.y)).toBe(1);
  });

  it('does not slip between two units that touch at the corners', () => {
    // The mover's corner of the board, shut by two units: the only way out was between them.
    const r = battle(
      [setup('t_mover', 0, 7), setup('t_dummy', 0, 6, still), setup('t_dummy', 1, 7, still)],
      [setup('t_dummy', 6, 1, still)],
    );
    expect(eventsOf(r, 'unitMoved').filter((e) => e.uid === uidOf(r, 't_mover'))).toEqual([]);
  });

  it('riders go in a straight line and through nobody', () => {
    let rides = 0;
    for (const def of ['camel_archer', 'dune_rider', 'horse_lord'])
      for (let seed = 1; seed <= 8; seed++) {
        const r = battle(
          [setup(def, 3, 6), setup('t_dummy', 2, 5, still), setup('t_dummy', 5, 6, still)],
          [setup('t_dummy', 4, 3, still), setup('t_dummy', 1, 3, still)],
          seed,
        );
        const me = uidOf(r, def);
        replay(r, (e, at) => {
          if (e.uid !== me) return;
          rides++;
          expect(straight(e.from, e.to), def).toBe(true);
          const [dx, dy] = [Math.sign(e.to.x - e.from.x), Math.sign(e.to.y - e.from.y)];
          for (let c = { ...e.from }; c.x !== e.to.x || c.y !== e.to.y;) {
            c = { x: c.x + dx, y: c.y + dy };
            for (const [uid, o] of at) if (uid !== me) expect(o, def).not.toEqual(c);
          }
        });
      }
    expect(rides).toBeGreaterThan(20);
  });

  it('holds in real fights, for everyone but the Chess Court, whose pieces move as pieces', () => {
    const units = Object.values(real.content.db.units).filter(
      (u) =>
        u.pool === 'player' &&
        u.faction !== 'chess' && // Digging under the board and stepping into a fallen ally's cell are skills, not walking.
        !/"(tunnel|takePlace)"/.test(JSON.stringify([u, real.content.db.abilities[u.ability]])),
    );
    let steps = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed);
      const side = (team: 'player' | 'enemy') => {
        const ids = Array.from({ length: 7 }, () => rng.pick(units).id);
        const cells = autoPlace(real, ids, team);
        return ids.map((def, i) => ({ def, items: [], cell: cells[i]! }));
      };
      replay(simulate({ seed, player: side('player'), enemy: side('enemy') }, real), (e) => {
        steps++;
        expect(straight(e.from, e.to), `seed ${seed}, unit ${e.uid}`).toBe(true);
      });
    }
    expect(steps).toBeGreaterThan(500);
  });
});
