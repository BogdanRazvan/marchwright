/** Spec 0111: the Sealed Auction. */
import { describe, expect, it } from 'vitest';
import { auction, lotValue } from '../src/core/minigames/auction';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const db = ctx.content.db;
const setup = (s: RunState) => setupFor(s, 'auction');
/** Set rival bids: lot i's best rival bid is `tops[i]`. */
const rigged = (s: RunState, tops: number[]) =>
  withSetup(s, {
    ...setup(s),
    rivals: [
      { name: 'Old Marta', bids: tops },
      { name: 'Sir Edric', bids: tops.map((t) => Math.max(0, t - 1)) },
    ],
  });

describe('the sealed auction', () => {
  it('rolls a component, a 1 star unit and a combined item, with rival bids for each', () => {
    const su = setup(play('auction'));
    expect(su.lots.map((l) => l.kind)).toEqual(['item', 'unit', 'item']);
    expect(db.items[su.lots[0]!.id as never]?.tier).toBe(1);
    expect(db.units[su.lots[1]!.id as never]?.stars).toBe(1);
    expect(db.items[su.lots[2]!.id as never]?.tier).toBe(2);
    for (const r of su.rivals) {
      expect(r.bids).toHaveLength(3);
      r.bids.forEach((b, i) => {
        expect(b).toBeGreaterThanOrEqual(1);
        expect(b).toBeLessThanOrEqual(lotValue(ctx, su.lots[i]!));
      });
    }
  });

  it('a bid that beats the rivals pays and takes the lot; a tie goes to you; a low bid or a pass costs nothing', () => {
    let s = rigged(play('auction', { inventory: [] }), [3, 4, 5]);
    const su = setup(s);
    const units = s.units.length;
    s = ok(s, { type: 'minigameMove', move: 6 });
    expect(s.gold).toBe(24);
    expect(s.inventory).toEqual([su.lots[0]!.id]);
    s = ok(s, { type: 'minigameMove', move: 4 }); // a tie
    expect(s.gold).toBe(20);
    expect(s.units).toHaveLength(units + 1);
    expect(s.units.at(-1)!.def).toBe(su.lots[1]!.id);
    s = ok(s, { type: 'minigameMove', move: 4 }); // below 5
    expect(s.gold).toBe(20);
    expect(s.inventory).toEqual([su.lots[0]!.id]);
    const st = phaseOf(s).state;
    expect(st).toMatchObject({ stage: 'done', outcome: 'won', paid: { gold: -10 } });
    expect(st.prizes).toEqual([su.lots[0]!.id, su.lots[1]!.id]);
  });

  it('passing every lot ends with nothing and no cost', () => {
    let s = play('auction');
    for (let i = 0; i < 3; i++) s = ok(s, { type: 'minigameMove', move: 0 });
    expect(s.gold).toBe(30);
    expect(phaseOf(s).state).toMatchObject({ outcome: 'lost', paid: { gold: 0 }, prizes: [] });
  });

  it('bars a bid above your gold, a move after the end, and Leave mid auction', () => {
    let s = play('auction', { gold: 5 });
    expect(err(s, { type: 'minigameMove', move: 6 })).toMatch(/bid/);
    expect(err(s, { type: 'minigameMove', move: -1 })).toMatch(/bid/);
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
    for (let i = 0; i < 3; i++) s = ok(s, { type: 'minigameMove', move: 0 });
    expect(err(s, { type: 'minigameMove', move: 0 })).toMatch(/Not playing/);
  });

  it('never pays gold', () => {
    expect(auction.maxGold(ctx)).toBe(0);
  });

  it('is deterministic', () => {
    expect(setup(play('auction'))).toEqual(setup(play('auction')));
  });

  it('a truncated save is refused, a whole one loads', () => {
    const s = play('auction');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    for (const key of ['lots', 'rivals']) {
      const { [key]: _gone, ...rest } = setup(s) as unknown as Record<string, unknown>;
      const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
      expect(loadSave(ctx, serializeSave(broken, 0)).ok, key).toBe(false);
    }
    const unknown = withSetup(s, { ...setup(s), lots: [{ kind: 'item', id: 'no_such_item' }] });
    expect(loadSave(ctx, serializeSave(unknown, 0)).ok).toBe(false);
  });

  it('the bot bids within its means and finishes', () => {
    let s = play('auction');
    const log = { picks: [] };
    for (let i = 0; i < 3; i++) s = botStep(ctx, s, log);
    const st = phaseOf(s).state;
    expect(st.stage).toBe('done');
    expect(s.gold).toBeGreaterThanOrEqual(0);
    for (const bid of st.moves ?? []) expect(bid).toBeLessThanOrEqual(15);
  });
});
