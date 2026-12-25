import { simulate } from './battle/simulate';
import type { BattleResult } from './battle/types';
import type { AchievementDef, AchievementRule } from './config/types';
import type { GameCtx } from './context';
import type { ItemId } from './ids';
import type { Phase, RunState } from './run/types';
import { rarityName, teamTraits } from './units';
import { forRun } from './warlord';

/** Days of the daily run by name, and whether a try of that day was played to its end (spec 0165). */
export type FinishedDays = Readonly<Record<string, { readonly finished?: boolean }>>;

type Fight = Extract<Phase, { kind: 'battle' }>;

const itemsOf = (s: RunState): ItemId[] => [...s.inventory, ...s.units.flatMap((u) => u.items)];

/** The units of your warband that fought and are still up at the end, by what they went in as. */
function standing(fight: Fight, result: BattleResult): readonly string[] {
  // A hired traveler comes after your own units, and summons have no place in the line up.
  const own = fight.fielded?.length ?? 0;
  return result.stats.flatMap((u) => {
    const def = u.setup !== undefined && u.setup < own ? fight.input.player[u.setup]?.def : undefined;
    return u.team === 'player' && u.survived && def !== undefined ? [def] : [];
  });
}

/**
 * The achievements an action earned, from the run before and after it (spec 0165). `daily` holds the daily scores
 * with this action already in them. The same one can be earned again: whoever keeps the list adds it once.
 */
export function earned(game: GameCtx, before: RunState, after: RunState, daily: FinishedDays): string[] {
  const ctx = forRun(game, before);
  const { units, items } = ctx.content.db;
  const starsOf = (id: string): number => units[id]?.stars ?? 0;

  const over = after.phase.kind === 'ended' && before.phase.kind !== 'ended' ? after.phase : null;
  const won = over?.outcome === 'victory';
  const ph = before.phase;
  /** The fight this action closed, if your own warband won it. */
  const fight = ph.kind === 'battle' && after.phase.kind !== 'battle' && ph.won && ph.fielded ? ph : null;
  const boss = fight !== null && before.map.nodes[fight.node]?.type === 'boss';
  let played: BattleResult | undefined;
  const stillUp = (f: Fight): readonly string[] => standing(f, (played ??= simulate(f.input, ctx)));

  const met = (rule: AchievementRule): boolean => {
    /** True of the run now, and not before the action. */
    const became = (holds: (s: RunState) => boolean): boolean => holds(after) && !holds(before);
    switch (rule.kind) {
      case 'bossBeaten':
        return (
          boss &&
          (rule.act === undefined || before.act + 1 === rule.act) &&
          (rule.health === undefined || before.health <= rule.health) &&
          (!rule.allStanding || stillUp(fight).length === fight.fielded?.length)
        );
      case 'runWon':
        return (
          won &&
          (rule.warlord === undefined || after.warlord === rule.warlord) &&
          (rule.trial === undefined || (after.trial ?? 0) >= rule.trial) &&
          (!rule.noLoss || after.stats.battlesLost === 0)
        );
      case 'unitStars':
        return became((s) => s.units.some((u) => starsOf(u.def) >= rule.stars));
      case 'veterans': {
        const enough = (ids: readonly string[]): boolean =>
          ids.filter((id) => starsOf(id) >= rule.stars).length >= rule.units;
        // The fight is played again only when enough of them went in.
        return fight !== null && enough(fight.input.player.map((u) => u.def)) && enough(stillUp(fight));
      }
      case 'itemBuilt':
        return after.stats.itemsBuilt
          .slice(before.stats.itemsBuilt.length)
          .some((id) => items[id]?.tier === rule.tier);
      case 'relic':
        return became((s) => itemsOf(s).some((id) => items[id]?.relic));
      case 'fullFaction':
        return (
          fight !== null &&
          teamTraits(
            ctx.content,
            fight.input.player.map((u) => u.def),
            ctx.warlord?.traits,
          ).some(({ trait, level }) => {
            const def = ctx.content.db.traits[trait];
            return def?.kind === 'faction' && level === def.thresholds.length - 1;
          })
        );
      case 'gold':
        return became((s) => s.gold >= rule.gold);
      case 'dailies':
        return (
          over !== null &&
          after.daily !== undefined &&
          Object.values(daily).filter((d) => d.finished).length >= rule.days
        );
    }
  };
  return ctx.config.achievements.filter((a) => met(a.rule)).map((a) => a.id);
}

/** What to do for it: `{key}` reads the rule's own number, `{rarity}` names its item tier. */
export function achievementText(ctx: GameCtx, def: AchievementDef): string {
  const numbers = def.rule as unknown as Readonly<Record<string, unknown>>;
  return def.description.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (key === 'rarity' && def.rule.kind === 'itemBuilt') return rarityName(ctx.config, def.rule.tier);
    const v = numbers[key];
    if (typeof v !== 'number') throw new Error(`achievement ${def.id}: no number at ${key}`);
    return String(v);
  });
}
