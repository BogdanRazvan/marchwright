# 0002. One file per character, stars and rarity

**Date**: 2026-11-28
**Status**: Accepted

## Summary

Every character (unit) gets its own file that holds six things: how it looks, its stats, what it casts,
what it upgrades into, its stars and its rarity. The game builds all units from these files, so changing a
character means editing one file. Stars now mean how many times a character has evolved (1 to 4), and
rarity now means how likely a character is to be offered (common and rare from the start, higher rarities
more often later in the run).

This was decided in an unattended (`--auto`) run. Every decision below is marked **Assumed** and waits for
you to ratify it.

## Context

Character data is spread over `src/content/roster.ts` (31 commons and their abilities),
`src/content/evolutions.ts` (187 evolved units generated from formulas: `ROLE_BASE`, `POWER_BY_LEVEL`,
`PATH_TUNING`), `src/content/units.ts` (assembly, the sentry turret, the act 1 boss),
`src/content/abilities.ts` and `src/art/look3d.ts` (looks dealt by formula from faction, role, rarity and a
hash). No single place shows what a character is.

`UnitDef.rarity` (1 to 4) is today the evolution level; only level 1 is offered, and offers roll a cost
(1 to 3) by floor from `config.economy.costOdds`. Turn speed is global: `config.battle.turnSpeedDegPerSec`
times role, faction and boss multipliers. Bleed is physical and fire, poison and frost are magic
(`src/content/elements.ts`), which already matches "armor reduces physical damage and bleed, magic armor
reduces magic damage and elemental damage over time". Saves store unit ids only.

## Requirements

**User stories**:

- As the designer, I want one file per character holding its looks, stats, abilities, upgrade, stars and
  rarity, so I can read and change a character in one place.
- As a player, I want early offers to include rare characters and later offers to lean to higher rarities.

**Acceptance criteria**:

- **AC-1**: Every unit (all 219: player, enemy and summon) has one file under `src/content/characters/<faction>/<id>.ts`
  with the sections `looks`, `stats`, `abilities`, `upgrade`, `stars`, `rarity`, plus identity
  (`id`, `name`, `faction`, `role`, `pool`, `cost`, `unlocked`). The content index is built only from these
  files; `roster.ts`, `evolutions.ts` and `abilities.ts` are gone and `units.ts` only converts files to `UnitDef`s.
- **AC-2**: `looks` holds everything the 3D figure uses: body, props, clips, palette (hue, accent hue, tone,
  gild, colour), `height`, projectile and feel. `look3d(def)` reads it; the dealing formulas are removed. Every
  unit's look is identical to before the change.
- **AC-3**: `stats` states each value explicitly: `maxHp` (health), `armor`, `magicResist` (magic armor),
  `moveSpeed`, `turnSpeed` (new, degrees per second, per character), `attackDamage`, `attackSpeed`, `range`
  (1 = melee, else cells), `maxMana`, `startingMana`, plus any extra stat the character already had. The battle
  reads turn speed from the unit's stats; the global turn speed multipliers are removed.
- **AC-4**: `abilities.cast` is the ability the character casts at full mana; `abilities.passive` is the evolved
  unit's passive. A base character defines its ability inline (values per star); its evolutions reference that
  same object. Two different abilities with one id are a content error.
- **AC-5**: `upgrade` lists one or two characters it evolves into (the player picks when there are two), each
  exactly one star higher with the same faction and role; a 4 star character lists none.
- **AC-6**: `stars` is 1 to 4. Three identical characters evolve (`config.units.mergeCount`), so a 3 star
  character takes nine 1 star ones. Everything that used the old evolution level (ability scaling, looks,
  aura, pips, sorting, enemy upgrades, tools) uses `stars`.
- **AC-7**: `rarity` is one of `common`, `rare`, `unique`, `legendary` (`config.units.rarities`). Only 1 star
  characters are offered; each offer slot rolls a rarity from `config.economy.rarityOdds` for the floor, then a
  character of that rarity. Floor 1 (and the starting draft) offers only common and rare; higher rarities get
  more likely on later floors. Evolved characters keep their base character's rarity.
- **AC-8**: With values carried over unchanged, battles are identical: the 80 battle fingerprints and the
  300 run sim report taken before the change match after the data move (before the rarity odds change).
- **AC-9**: The UI shows stars (★) and rarity with their new meanings: unit cards, tooltips, chips, the board
  editor, the evolution choice, the libraries and the battle bars.
- **AC-10**: Content validation and tests cover: every file has all six sections, upgrade targets exist and are
  one star higher with the same faction and role, stars within 1 to 4, rarity known, every rarity has odds on
  every floor, the characters index lists every file, and an existing save loads.

## Options considered

### Option 1: One TypeScript module per unit, generated once from today's code (chosen)

**Pros**: type checked, readable, every character editable alone; generated values are exactly today's, so
battles do not change. **Cons**: 219 files; evolved stats stop following the formulas (by design: they are now data).

### Option 2: One file per base character holding its whole upgrade line

**Pros**: 32 files. **Cons**: an evolved character is not "its own file", which the request asks for.

### Option 3: JSON files

**Pros**: tool friendly. **Cons**: no type checking for abilities and effects; the CLI tools would need loaders.

## Decision

**Chosen option**: Option 1. **Assumed** (auto run).

Further decisions, each **Assumed**:

- Rarity tiers map from today's base cost: cost 1 → common, cost 2 → rare, cost 3 → unique; no legendary base
  characters exist yet. The boss is legendary, the sentry turret common. `cost` (price) is unchanged.
- `rarityOdds` keeps today's `costOdds` from floor 4 on; floors 1 to 3 rise steadily with rare (88/12, 85/15, 82/18). The
  legendary column is zero until legendary characters exist. The starting draft rolls floor 1 odds instead of a
  fixed cost (`run.draftCost` is removed).
- "4 max" means 4 stars (today's four levels, three evolutions).
- Stat keys keep the engine names (`maxHp`, `magicResist`, `range`) with plain comments, so files match items
  and traits.
- Max mana stays as today (70 to 100 by role); the request's "usually 100%" is read as "casts whenever its mana
  is full".
- Battle event `unitSpawned.rarity` becomes `stars`.

## Feature design

**Value sourcing**:

| Value            | Source                                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------- |
| a file's `looks` | today's `look3d(def)` output, generated once                                                                   |
| `turnSpeed`      | `480 × role × faction × boss` multipliers today, exact value generated once                                    |
| other stats      | today's `UnitDef.stats` plus `config.battle.defaultStats` for unset `magicResist`, `moveSpeed`, `startingMana` |
| `stars`          | today's `UnitDef.rarity`                                                                                       |
| `rarity`         | base character's `cost` (1, 2, 3 → common, rare, unique); evolutions inherit from their 1 star ancestor        |
| `abilities.cast` | base: today's `AbilityDef`; evolutions: import of the base file's object                                       |
| offer rarity     | `config.economy.rarityOdds[floor]`, rarities with no characters skipped                                        |

**Key invariants**: unit ids unchanged (saves need no migration); `src/core` stays pure; the same input gives
the same battle result.

## Build plan

Tracer bullet (no approach on record):

1. [x] Generator (one-off script) writes the 219 files and `src/content/characters/index.ts` from today's
       code; `units.ts` builds `UnitDef`s from them; `look3d` reads `looks`; per character `turnSpeed`; old
       sources removed. Fingerprints and sim match, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-8**
2. [x] Stars and rarity in the engine: `stars` replaces the old level, `rarity` tier added, `rarityOdds`
       offers and draft, satisfies **AC-6**, **AC-7**
3. [x] UI for stars and rarity, satisfies **AC-9**
4. [x] Validation and tests, satisfies **AC-10**
5. [x] Balance check (`npm run sim`, `npm run evolutions`) and docs (README content section)

## Consequences

- Evolved characters' numbers are now data, not formulas: retuning a whole line means editing its files (the
  balance tools still measure them).
- Early runs are a little stronger (rare characters on floors 1 and 2, and in the draft).

## Follow-up

- Ratify every **Assumed** decision above.
- Legendary base characters, if wanted, need new characters and odds.
- The "rarity follows price" check (common = cost 1, rare = 2, unique = 3) lives only in
  `tests/characters.test.ts`; drop it if a rarity should ever cost something else.
