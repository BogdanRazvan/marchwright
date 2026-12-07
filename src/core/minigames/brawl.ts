/**
 * The tavern brawl (spec 0059 step 5, spec 0092): your strongest units against the house team, 2 against 2
 * or 3 against 3, never one on one. The house champion is from the act's elite pool, one star above the most
 * the floor's enemies may field, and carries an item; the rest of the house are elites at the floor's stars.
 * All have the floor's scaling. Win: gold and attack on each brawler. Lose: they are wounded.
 */
import type { BattleUnitSetup } from '../battle/types';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { UnitId } from '../ids';
import type { MapNode } from '../map/types';
import { localFloor } from '../run/acts';
import { fail, type Draft } from '../run/draft';
import { autoPlace, scalingBonus } from '../run/enemies';
import { itemPool } from '../run/offers';
import { withWound } from '../run/places';
import { stream } from '../run/stream';
import type { MinigamePhase, MinigameSetup, OwnedUnit } from '../run/types';
import { fightOut, strongest, toBattle } from './common';

/** The most stars an enemy may have on this act floor (from the star caps), plus one, at most max stars. */
export function championStars(ctx: GameCtx, act: ActDef, floor: number): number {
  const at = (t: readonly number[] | undefined): number =>
    t ? (t[floor - 1] ?? t[t.length - 1] ?? Infinity) : Infinity;
  const top = at(act.scaling.threeStarCap) > 0 ? 3 : at(act.scaling.evolvedCap) > 0 ? 2 : 1;
  return Math.min(ctx.config.units.maxStars, top + 1);
}

export function rollBrawl(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): MinigameSetup {
  const floor = localFloor(ctx, act.id, node.floor);
  const target = championStars(ctx, act, floor);
  const pool = [...act.elitePool].sort();
  const { defs, item } = stream(s, 'minigames', (r) => {
    const size = r.pick(ctx.config.places.minigame.brawl.sizes);
    let champ: UnitId = r.pick(pool);
    for (let guard = 0; guard < 4; guard++) {
      const d = ctx.content.db.units[champ];
      if (!d || d.stars >= target || !d.evolvesInto.length) break;
      champ = r.pick(d.evolvesInto);
    }
    const rest = Array.from({ length: size - 1 }, (): UnitId => r.pick(pool));
    const comps = itemPool(ctx, 1);
    return { defs: [champ, ...rest], item: comps.length ? r.pick(comps) : null };
  });
  const cells = autoPlace(ctx, defs, 'enemy');
  const bonus = scalingBonus(act, floor);
  const house: BattleUnitSetup[] = defs.map((def, i) => ({
    def,
    items: i === 0 && item ? [item] : [],
    cell: cells[i] ?? fail('No ground for the brawl'),
    ...(bonus.pct ? { bonus } : {}),
  }));
  return { game: 'brawl', house, units: brawlers(ctx, s.units, house.length) };
}

/** Your side of a brawl: your strongest units, as many as the house fields, or none when you have too few. */
export function brawlers(ctx: GameCtx, units: readonly OwnedUnit[], size: number): number[] {
  const best = strongest(ctx, units).slice(0, size);
  return best.length === size ? best.map((u) => u.uid) : [];
}

export function playBrawl(ctx: GameCtx, s: Draft, ph: MinigamePhase): void {
  if (ph.setup.game !== 'brawl') fail('Not a brawl');
  const ours = ph.setup.units.map(
    (uid) => s.units.find((x) => x.uid === uid) ?? fail('No unit to brawl with'),
  );
  if (ours.length < 2 || ours.length !== ph.setup.house.length) fail('Not enough units to brawl');
  const cells = autoPlace(
    ctx,
    ours.map((u) => u.def),
    'player',
  );
  const player: BattleUnitSetup[] = ours.map((u, i) => ({
    def: u.def,
    items: u.items,
    cell: cells[i] ?? fail('No ground for the brawl'),
    bonus: withWound(ctx, u),
  }));
  const { input, result } = fightOut(ctx, s, ph.node, 'brawl', player, ph.setup.house);
  const won = result.winner === 'player';
  const gold = won ? ctx.config.places.minigame.brawl.gold : 0;
  const uids = ours.map((u) => u.uid);
  toBattle(
    s,
    ph.node,
    'brawl',
    input,
    won,
    { gold, item: null },
    {
      ...ph,
      state: { stage: 'done', units: uids, outcome: won ? 'won' : 'lost', paid: { gold, item: null } },
    },
    uids,
  );
}
