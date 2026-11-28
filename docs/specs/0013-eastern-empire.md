# 0013. Eastern Empire replaces the ninjas

**Date**: 2026-11-28
**Status**: Accepted

## Summary

The ninja faction (63 characters) is removed. A new faction, the Eastern Empire, takes its place with three
lines of three: Genin > Chūnin > Jonin (common), Samanera > Bhikkhu > Thera Monk (rare) and Ashigaru >
Gokenin > Daimyo (rare). Their abilities need a dozen small new battle mechanics, added as general effects,
stats and trigger options so other factions can use them. Looks use the existing KayKit bodies and props as
stand-ins. Decisions the roster left open are marked **Assumed**.

## Requirements

- **AC-1**: No ninja character, trait, colour, emblem, spell school or pool entry remains (`grep -rn ninja src
tests` finds only the removed ids listed for old saves). Old saves holding ninja units fall back to a new
  run, as with the templars (spec 0004).
- **AC-2**: The nine characters exist, one file each, one upgrade each, lines ending at 3★, with the roster's
  rarity, stars, range, attack priority (the default: a random enemy in reach, else the nearest), turn speed
  (very fast 768, fast 624, slow 336), battle styles and stats as mapped below.
- **AC-3**: New mechanics, each tested:
  - trigger option `perUnitLimit`: fires at most N times per other unit (Genin's first strike);
  - target `nearest` with `ranged` (the nearest enemy that is not melee) and `random` with `excludeSelf`;
  - stats `rampAttackSpeed` and `rampCap`: each consecutive attack on the same target is faster, up to a cap;
  - ability `everyAttacks`: cast for free every Nth basic attack, without changing target (Chūnin);
  - effect `deathWard`: the first hit that would kill the unit leaves it at 1 health (Jonin);
  - ability `maxCasts`: the unit casts at most N times a battle (Jonin);
  - stat `duelDodge`: extra dodge chance while exactly one enemy is targeting the unit (Samanera);
  - trigger option `sameTarget`: the `everyN` count restarts when the event target changes (Samanera);
  - stats `blockFirstAttacks` and `reflectBlocked`: the first N attacks from each enemy are blocked, and a
    share of each blocked attack is sent back (Bhikkhu, Thera);
  - stat `damageWhenHurt`: more attack damage the more health is missing (Thera);
  - stat `hitsToBreak`: each attack takes exactly 1 health and nothing else hurts (Thera's statue);
  - stat `reachBonus`: more attack damage on a target 2 or more cells away (Ashigaru);
  - effect `dropTarget`: the target stops attacking the caster's ally it was fighting (Ashigaru);
  - trigger `onAllyAttacked` with `allyRanged` and option `cooldownSec` (Gokenin);
  - targeting `adjacentFirst`, stat `adjacentDamageBonus` and trigger option `minDistance` (Daimyo).
- **AC-4**: Every ability and passive description uses tokens or matches its numbers; stat-based passives
  state their numbers in words like Longbowmen's Long Draw.
- **AC-5**: The Eastern Empire faction bonus is inside its budget band (`npm run factions -- --trait empire`).
- **AC-6**: Looks use the closest existing body and gear; every stand-in is listed below.
- **AC-7**: `npm run check` and `npm run build` pass; `npm run stars` holds every new link to the floor; the
  bot win rate (`npm run sim -- --runs 500`) stays between 25% and 32%.

## Decision

**Roster** (words mapped to numbers against same style and star units; ninjas' old melee damage dealers as
the melee reference):

| Unit          | Stars, rarity, cost | Range, turn | Styles            | Health, armor, MR | Attack, speed | Mana     |
| ------------- | ------------------- | ----------- | ----------------- | ----------------- | ------------- | -------- |
| Genin         | 1★ common, 1        | 1, 768      | dps               | 680, 30, 15       | 58, 0.85      | 70 / 0   |
| Chūnin        | 2★ common, 4        | 1, 768      | dps               | 1610, 25, 10      | 105, 1.25     | none     |
| Jonin         | 3★ common, 12       | 6, 768      | summoner, support | 1700, 15, 20      | 90, 0.7       | 100 / 40 |
| Samanera Monk | 1★ rare, 2          | 1, 768      | tank, dps         | 820, 35, 20       | 55, 0.75      | 70 / 20  |
| Bhikkhu Monk  | 2★ rare, 4          | 1, 768      | tank, dps         | 1550, 55, 30      | 105, 0.75     | 80 / 20  |
| Thera Monk    | 3★ rare, 12         | 1, 336      | tank, dps         | 3200, 85, 45      | 230, 0.55     | none     |
| Ashigaru      | 1★ rare, 2          | 2, 624      | dps, disabler     | 620, 15, 10       | 58, 0.75      | 70 / 0   |
| Gokenin       | 2★ rare, 4          | 1, 624      | dps, support      | 1520, 30, 15      | 150, 0.8      | none     |
| Daimyo        | 3★ rare, 12         | 6, 624      | dps, tank         | 3000, 80, 40      | 170, 0.7      | none     |

**Abilities**:

- **Genin**. Passive First Strike: his first attack on each enemy deals 80% of his attack damage extra. Active
  Vanish: turns invisible for 2s, dashes to the nearest enemy that isn't melee, and strikes it.
- **Chūnin**. Passive Quickening: each attack in a row on the same enemy is 12% faster, up to 60%. Active
  Shuriken: every 5th attack throws a shuriken at a random enemy (150% of attack damage) without changing
  target.
- **Jonin**. Passive Shadow Ward: at the start of battle, two other allies are warded; the first time each
  would drop to 0 health, it stays at 1. Active Call the Genin: summons 2 Genin (at most twice a battle). The
  summoned Genin is its own summon unit, `jonin_genin`, sized for a 3★ caller (1300 health, 110 attack).
- **Samanera Monk**. Passive Still Mind: 10% chance to block an attack, 25% while only one enemy is attacking
  him. Active Flurry: his next 3 attacks are twice as fast; if all 3 hit the same enemy, it is stunned 1.5s.
- **Bhikkhu Monk**. Passive Iron Palms: the first two attacks from each enemy are blocked. Active Leaping
  Strike: leaps to the most hurt enemy within 4 cells, deals 220 damage and stuns it 1.5s.
- **Thera Monk**. Passives: the first attack from each enemy is blocked and sent back at full damage; his
  attacks deal up to 80% more as he loses health; when he dies he becomes a stone statue that taunts enemies
  within 2 cells for 12s and breaks after exactly 6 attacks. No active ability.
- **Ashigaru**. Passive Yari Reach: he strikes from 2 cells, and deals 40% more to a target 2 cells away.
  Active Shove: pushes his target back 1 cell; if it was fighting another ally, it lets go of that ally.
- **Gokenin**. Passive Retainer's Duty: when an enemy attacks a ranged ally in melee, he dashes to it, taunts
  it for 3s and makes it bleed (40 a cell it moves, 4s); at most once every 5s. No active ability.
- **Daimyo**. Passive Bow and Blade: shoots by default and each arrow also hits the enemy nearest his target
  for 100% of his attack damage; when an enemy is next to him he turns on it with the katana for 60% more
  damage. No active ability.

**Faction bonus** (Assumed, shape: exactly 3, a pact no other faction uses): with exactly 3 Eastern Empire
units, they attack 40% faster and dodge 15% of attacks (4.4% team power a slot, band 4% to 7%).

**Looks** (stand-ins in italics are to be replaced by real assets later):

| Unit          | Body              | Gear                                                                | Colours              |
| ------------- | ----------------- | ------------------------------------------------------------------- | -------------------- |
| Genin         | Rogue_Hooded      | 1H_Sword                                                            | dark indigo          |
| Chūnin        | Rogue_Hooded      | Knife + Knife_Offhand (_sai_)                                       | white                |
| Jonin         | Rogue_Hooded      | 1H_Sword, Rogue_Cape (_vest_)                                       | indigo, brown accent |
| Samanera Monk | Rogue             | 2H_Staff                                                            | orange               |
| Bhikkhu Monk  | Rogue             | Knife + Knife_Offhand (_tonfa_)                                     | red                  |
| Thera Monk    | Rogue, height 1.3 | 2H_Axe (_huge club_)                                                | red                  |
| Ashigaru      | Rogue             | Spear (_yari_), Jingasa (a cone built in code)                      | dark lacquer         |
| Gokenin       | Knight            | 1H_Sword + 1H_Sword_Offhand (_katana and wakizashi_)                | navy                 |
| Daimyo        | Knight, gilded    | Longbow, Knight_Helmet (_crested kabuto_), Knight_Cape (_jinbaori_) | red and gold         |

Summons: the statue reuses the Thera Monk's body in grey stone; the summoned Genin reuses the Genin's looks.

## Build plan

1. Engine: the AC-3 mechanics (types, simulate, text, format, content checks), each with a test.
2. Remove the ninjas and every reference; old ninja ids join the removed list for old saves.
3. Add the faction, the nine characters, the two summons, and the act 1 pools.
4. Update the tests that used ninja units; add roster and mechanics tests.
5. Balance: `npm run factions`, `npm run stars`, `npm run comps`, `npm run sim`; record in `docs/PLAN.md`.

## Consequences

- 63 characters become 9 (plus 2 summons): fewer melee damage dealers overall; the star balance teammates
  (`FIXED_MATES`) lose their ninja shooters and are picked again.
- Mechanics are general: any faction can use them later.

## Follow-up

- [ ] Assumed: Ashigaru 1★ with reach 2; Gokenin upgrades to Daimyo; very fast turning is 768; the faction
      bonus; Bhikkhu leaps to the most hurt enemy within 4 cells; the statue's 6 attacks and 12s taunt.
- [ ] Assets for the stand-ins listed above.

## Build notes

- Chūnin and Gokenin came out under the star floor at the words' numbers (+37% and +60%) and were raised
  to 1610 / 105 and 1520 / 150 (steps above +110%).
- With the ninjas gone, the star report's fixed shooter teammates are the Gun Drone line; five older links
  dipped under the floor against them and were lifted 5% to 8% (Ancient Longbowman, Keen, Thornbound and
  Wild Hawkeye, Knight).
- The ninjas were also filler in `npm run factions` and enemies in the pools, so faction tiers and the bot
  win rate moved: Templars 74 / 47 to 50 / 32 (2 units) and 55 / 35 (4 units); Mages 2.5 / 3.5 / 3.5 to
  2.5 / 3 / 3 mana a second; late floor enemy budgets back up by 1 to 3. The Mages' 2 unit tier now reads
  weak (1.9% a slot): kept on purpose, since raising it undoes the healing fix (spec 0010) and the floor 1
  pair fix (spec 0011). A shape change (different bonuses per tier) needs your decision.
- Bot win rate: 30.4% (500 runs, seeds 1+) and 27.0% (400 runs, seeds 2000+).
- Summons never keep a side in the fight, so the Thera Monk's statue only matters while an ally stands.
- The Ashigaru first wore a 2H sword and the Barbarian's horned hat, which read as a berserker. He now carries
  the Spear and a jingasa: `EXTRA_PROPS` gained gear built from a shape (`shape: cone`), hung on the head.
