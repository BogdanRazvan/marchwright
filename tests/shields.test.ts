import { describe, expect, it } from 'vitest';
import { contentDb } from '../src/content';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** Spec 0134: a shield landing on a unit that still has one adds only half. */
describe('shields on shields', () => {
  /** The oath's own shares, for the bearer and for the ally next to him. */
  const [mine, theirs] = contentDb.items.guardians_oath!.triggers![0]!.steps.map((st) => {
    const e = st.effects[0]!;
    if (e.type !== 'shield' || !('pct' in e.amount)) throw new Error('not a shield');
    return Number(e.amount.pct.value) / 100;
  }) as [number, number];

  it('adds half while the first one holds', () => {
    const r = battle(
      [
        setup('t_striker', 2, 4, { items: ['guardians_oath'] }),
        setup('t_dummy', 3, 4, { items: ['guardians_oath'] }),
      ],
      [setup('t_dummy', 2, 0)],
    );
    const on = eventsOf(r, 'shield').filter((s) => s.tick === 0 && s.target === uidOf(r, 't_striker'));
    expect(on).toHaveLength(2);
    const hp = (id: string) => eventsOf(r, 'unitSpawned').find((e) => e.uid === uidOf(r, id))!.maxHp;
    const own = Math.round(hp('t_striker') * mine);
    const other = Math.round(
      eventsOf(r, 'unitSpawned').find((e) => e.def === 't_dummy' && e.team === 'player')!.maxHp * theirs,
    );
    expect(on[0]!.amount).toBe(own);
    expect(on[1]!.amount).toBe(Math.round(other * ctx.config.battle.shieldOnShieldMult));
    expect(on[1]!.total).toBe(on[0]!.amount + on[1]!.amount);
  });

  it("never cuts the Vanguards' own share of their bonus", () => {
    const four = contentDb.traits.vanguard!.thresholds.find((t) => t.count === 4)!;
    expect(four.memberTriggers![0]!.steps[0]!.effects[0]).toMatchObject({ type: 'shield', whole: true });
    const ids = Object.values(contentDb.units)
      .filter(
        (u) =>
          u.pool === 'player' &&
          u.stars === 1 &&
          u.class === 'vanguard' &&
          !JSON.stringify(u.passive ?? {}).includes('onBattleStart'),
      )
      .slice(0, 4)
      .map((u) => u.id);
    const r = battle(
      ids.map((id, i) => setup(id, i, 5)),
      [setup('t_dummy', 2, 0)],
    );
    const spawn = eventsOf(r, 'unitSpawned').find((e) => e.def === ids[0])!;
    const got = eventsOf(r, 'shield').filter((s) => s.tick === 0 && s.target === spawn.uid);
    const shares = [four.triggers, four.memberTriggers].map((t) => {
      const e = t![0]!.steps[0]!.effects[0]!;
      return e.type === 'shield' ? (e.amount.pct!.value as number) / 100 : NaN;
    });
    expect(got.map((s) => s.amount)).toEqual(shares.map((x) => Math.round(spawn.maxHp * x)));
  });
});
