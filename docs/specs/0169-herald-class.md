# 0169. Herald: a fifth class, split off from Mystic

**Date**: 2026-12-27
**Status**: Built, approved by the user on 2026-12-27

## Why

Mystic holds 41 of the 123 unit lines and mixes damage casters, disablers, summoners and support. The other three classes
hold 23 to 30 lines, nearly all with one job. The user asked whether the game needs more classes, agreed to one support
class, and ruled out a healing bonus: the game needs fewer heals, not more.

## Decision

The 17 Mystic lines tagged `support` become **Heralds**. A Herald's bonus turns your team's casts into one big hit.

| Units     | Bonus                                                                                                                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2 Heralds | **Call to arms**: each time one of your units casts its skill, your unit with the most attack damage is called. Its next attack that hits deals 160% of its attack damage as extra physical damage. |
| 4 Heralds | The same, and when a Herald casts, every ally within 2 cells of it is called too.                                                                                                                   |

- A unit holds one call at a time. A new call before it attacks is not saved up.
- The caster can call itself, if it has the most attack damage. Sleeping units are skipped.
- No healing, no shield, no mana. It is not a flat stat either: you see the call go out, then the hit land.
- It rewards a mix: casters to make the calls, one strong attacker to use them. At 4, where you place the Heralds matters.

**Why this and not another bonus**

- Mana or faster casting: Ringmaster, Signifer and the Carnival do it, and Mystic already owns casting.
- Attack speed for the team: the Eastern Dynasty's.
- Less healing for the enemy: the Coven's hex.
- Stronger or longer buffs: hard to see in a fight, and useless for teams without buffs.

## Who moves

All three stars of each line. Their skills, stats and factions stay as they are.

| Faction         | Line (1 star)   | Rarity    |
| --------------- | --------------- | --------- |
| Eastern Dynasty | Dao Initiate    | Legendary |
| Barrow Host     | Gravedigger     | Common    |
| Barrow Host     | Bone Priest     | Rare      |
| Sun Sultanate   | Sun Priestess   | Rare      |
| Sun Sultanate   | Djinn Binder    | Unique    |
| Sun Sultanate   | Grand Vizier    | Legendary |
| Legion          | Signifer        | Rare      |
| Orc Warbands    | Blood Shaman    | Rare      |
| Grand Carnival  | Ringmaster      | Legendary |
| Moonbound       | Moon Priestess  | Rare      |
| Dragon Cult     | Acolyte         | Common    |
| Dragon Cult     | Hoard Keeper    | Unique    |
| Mirror Order    | Silvered Sister | Rare      |
| Living Library  | Reader          | Legendary |
| Hourglass Monks | Sand Novice     | Rare      |
| Chess Court     | Bishop          | Rare      |
| Bramble Pact    | Briar Crone     | Rare      |

After the move the Sultanate, Legion, Orcs, Moonbound and Chess Court have no Mystic. Seven factions have no Herald: the
Oathbound, Frostborn, Amberwood, Deepforge, Coven, Dreamwalkers and Unlit.

## Measured on a throwaway copy

Lines of each class in a run's pool, 3,000 drawn pools:

| Class    | Today: average, runs with 4 or more | After: average, runs with 4 or more |
| -------- | ----------------------------------- | ----------------------------------- |
| Vanguard | 4.6, 82%                            | 4.6, 82%                            |
| Blade    | 5.0, 85%                            | 4.9, 83%                            |
| Marksman | 4.2, 70%                            | 4.2, 69%                            |
| Mystic   | 6.2, 96%                            | 3.7, 49%                            |
| Herald   |                                     | 2.7, 26% (2 or more: 91%)           |

Power of each bonus per unit, `npm run factions`; the target is 3 to 5.5%:

| Bonus                     | Power per unit   | Fights measured |
| ------------------------- | ---------------- | --------------- |
| Herald 2, at 160%         | 3.3%             | 80              |
| Herald 4, at 160%         | 5.1%             | 80              |
| Herald 4, at 190%         | 6.0%, too strong | 80              |
| Mystic 2, today and after | 4.4% and 3.0%    | 40              |
| Mystic 4, today and after | 4.3% and 3.6%    | 40              |

Mystic stays in its target without a change to its numbers, though the 2 bonus is at the bottom edge.

## What to build

No new battle rule is needed: `onCast`, `strongestAwake`, an `area` around the caster and a one-charge buff all exist.

- `src/content/traits.ts`: the `herald` trait, tiers 2 and 4. The 51 character files: `class: 'herald'`.
- **Code that treats Mystics as casters must include Heralds**, or they silently change: magic attacks (`content/units.ts`),
  items for enemies (`core/run/enemies.ts`), items for the bot (`tools/playerBot.ts`).
- `src/art/traitMarks.ts`: a war horn on an olive tile. `src/ui/theme.ts`: its colour. `CLASSES` in `src/ui/eventCards.ts`.
- `src/ui/effectInfo.ts`: the words for `called`. `BattleView3D.ts`: a colour for it, and a clear mark on the called unit.
- The Wandering Bard gives a random 2-cost Herald, was a Mystic. 23% of runs would have had no 2-cost Mystic to give. With
  no 2-cost Herald in the run either, it gives any 2-cost unit, and the choice says so.
- Tests that list the classes: `classes`, `items`, `attackTypes`.
- `AGENTS.md` and `README.md` where they name the classes.

## Acceptance criteria

- **AC-1**: the 17 lines are Heralds at every star, still deal magic damage with attacks, and keep their skills and stats.
- **AC-2**: with 2 Heralds, any ally's cast calls the awake ally with the most attack damage; its next hit deals the extra
  damage once, and the call is gone. A miss or a dodge does not use it up.
- **AC-3**: with 4, a Herald's cast also calls every ally within 2 cells. Another unit's cast does not.
- **AC-4**: no part of the bonus heals or shields.
- **AC-5**: a called unit can be seen in the fight, and its effect list says what the call does.
- **AC-6**: every Herald and Mystic tier is in its band in `npm run factions` at 120 fights; `npm run gauntlet` moves by no
  more than 3 points for each act's boss, or the difficulty is tuned back.
- **AC-7**: `npm run match-model` is run again, since the even matches were measured on today's classes.

## Not included

- **Fewer heals.** Its own change with its own balance pass: spec 0170.
- A Summoner class (12 lines) or an Assassin class: too few lines in a run to reach 4.

## Result

Power per unit, `npm run factions` at 120 fights (target 3 to 5.5%): Herald 2 3.0%, Herald 4 5.1%, Mystic 2 3.5%, Mystic 4 3.9%.

`npm run gauntlet`, 240 fights, wins of the user's warbands:

|                           | Before      | After       |
| ------------------------- | ----------- | ----------- |
| Act 1 battle, elite, boss | 68, 79, 84% | 70, 80, 84% |
| Act 2                     | 51, 15, 51% | 51, 9, 48%  |
| Act 3                     | 62, 22, 50% | 55, 11, 36% |

**AC-6 is not met for act 3**: its boss moved 14 points. The enemies did not get harder. Both recorded act 3 warbands held
exactly two Mystics, one of them now a Herald (Signifer, Dao Initiate), so they lost the Mystic bonus. With those two lines put
back to Mystic the act 3 numbers are 66, 22, 50%. A player picks units knowing the classes, so the difficulty was left alone.
