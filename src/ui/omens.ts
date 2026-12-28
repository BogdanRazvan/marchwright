import type { GameCtx, Omen } from '../core';

/** What an omen (spec 0109) waits to do, in a line: the top bar's chip and an event's result. */
export function omenText(ctx: GameCtx, o: Omen): string {
  const db = ctx.content.db;
  switch (o.kind) {
    case 'harder':
      return `Your next ${o.on} fields a better armed team${o.gold > 0 || o.itemTier !== undefined ? `; win it for ${[o.gold > 0 ? `${o.gold} gold` : '', o.itemTier !== undefined ? 'an item' : ''].filter(Boolean).join(' and ')}` : ''}`;
    case 'foeJoins':
      return `${db.units[o.unit]?.name ?? o.unit} joins the enemy in your next fight`;
    case 'tithe': {
      const what = [
        o.gold ? `${o.gold > 0 ? 'gain' : 'pay'} ${Math.abs(o.gold)} gold` : '',
        o.health ? `${o.health > 0 ? 'heal' : 'lose'} ${Math.abs(o.health)} health` : '',
      ]
        .filter(Boolean)
        .join(' and ');
      return `After each of your next ${o.fights === 1 ? 'fight' : `${o.fights} fights`}: ${what}`;
    }
    case 'skip':
      return 'You sail past your next battle';
    case 'bossHp':
      return `The boss of this act fights with ${o.pct}% less health`;
    case 'shopTax':
      return `Recruits cost ${o.gold} gold more at your next ${o.visits === 1 ? 'recruit row' : `${o.visits} recruit rows`}`;
  }
}

/** Whether an omen helps you (shown green) or costs you (red). */
export function omenGood(o: Omen): boolean {
  if (o.kind === 'tithe') return (o.gold ?? 0) + (o.health ?? 0) > 0;
  return o.kind === 'skip' || o.kind === 'bossHp';
}
