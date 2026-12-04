/**
 * The tavern brawl (spec 0059 step 5): your strongest unit against the house champion, 1 against 1. The
 * champion is from the act's elite pool, one star above the most the floor's enemies may field, with the
 * floor's scaling. Win: gold and attack on that unit. Lose: it is wounded.
 */
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { UnitId } from '../ids';
import type { MapNode } from '../map/types';
import { localFloor } from '../run/acts';
import { fail, type Draft } from '../run/draft';
import { autoPlace, scalingBonus } from '../run/enemies';
import { stream } from '../run/stream';
import type { MinigamePhase, MinigameSetup } from '../run/types';
import { fightOut, soloSetup, strongest, toBattle } from './common';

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
  const def = stream(s, 'minigames', (r) => {
    let id: UnitId = r.pick([...act.elitePool].sort());
    for (let guard = 0; guard < 4; guard++) {
      const d = ctx.content.db.units[id];
      if (!d || d.stars >= target || !d.evolvesInto.length) break;
      id = r.pick(d.evolvesInto);
    }
    return id;
  });
  const [cell] = autoPlace(ctx, [def], 'enemy');
  if (!cell) fail('No ground for the brawl');
  const bonus = scalingBonus(act, floor);
  const best = strongest(ctx, s.units)[0];
  return {
    game: 'brawl',
    champion: { def, items: [], cell, ...(bonus.pct ? { bonus } : {}) },
    unit: best?.uid ?? null,
  };
}

export function playBrawl(ctx: GameCtx, s: Draft, ph: MinigamePhase): void {
  if (ph.setup.game !== 'brawl') fail('Not a brawl');
  const u = s.units.find((x) => x.uid === (ph.setup.game === 'brawl' ? ph.setup.unit : null));
  if (!u) fail('No unit to brawl with');
  const { input, result } = fightOut(ctx, s, ph.node, 'brawl', [soloSetup(ctx, u)], [ph.setup.champion]);
  const won = result.winner === 'player';
  const gold = won ? ctx.config.places.minigame.brawl.gold : 0;
  toBattle(
    s,
    ph.node,
    'brawl',
    input,
    won,
    { gold, item: null },
    {
      ...ph,
      state: { stage: 'done', unit: u.uid, outcome: won ? 'won' : 'lost', paid: { gold, item: null } },
    },
    [u.uid],
  );
}
