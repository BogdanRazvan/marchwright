# 0030 · Classes: a second bonus for every unit

**Status**: Built 2026-11-30, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-11-30
**Authorized by**: raz-modex, in chat ("each unit to have two bonuses, a faction bonus and a unit type
bonus, similar to how it is in autochess"; "most will give to all your units", some to members only or
more to members; "go with your recommendations")

## Decision

- Every unit a player can field has a **class** (`class` in its character file), kept through its
  line like its faction. Classes are traits of `kind: 'class'` and count distinct unit IDs, like
  factions. Battle styles (Striker, Guardian...) stay as descriptive tags.
- Four classes, crossing factions: **Vanguard** (Squire, Samanera Monk lines), **Blade** (Scout,
  Genin, Ashigaru), **Mystic** (Monk, Dao, Onmyōji), **Marksman** (Foot Archer; the next empire line
  should be an archer, then Marksman gets a 4 tier).
- **Who a bonus reaches**: a threshold's `appliesTo` ('allAllies' or 'members') plus, new,
  `memberStats` and `memberTriggers`: extra for the trait's own units. Pattern: the first tier is small
  and team-wide; the 4 tier is team-wide or mixed; members-only is for deep traits (6+ lines).
- Classes 2 / 4 (Marksman 2 for now). Templars turn team-wide; the Empire's exactly-3 tier is mixed.
- No class buffs a stat a faction leads with (Templars: armor and magic resist; Empire: attack speed and dodge).

## Assumption built on (numbers, budgeted with `npm run factions`)

| Trait       | 2 (or the Empire's 3)                                   | 4                                   |
| ----------- | ------------------------------------------------------- | ----------------------------------- |
| Templars    | all: +23 armor, +17 MR                                  | all: +45 armor, +35 MR              |
| Empire (=3) | all: +10% attack speed; Empire: +30% more and 15% dodge | =6: Empire +25% more, 12% dodge     |
| Vanguard    | all: shield 16% max health at start                     | all: 18%; Vanguards 15% more        |
| Blade       | all: 20% chance to strike again                         | all: 22%; Blades a second 30% roll  |
| Mystic      | all: +35 ability power                                  | all: +45; Mystics +20 starting mana |
| Marksman    | all: +7% attack damage per cell to the target           | —                                   |

Enemies got 7% more battle budget (both acts) to bring the bot's win rate back into 25 to 40%.

## Code area

`src/core/defs.ts`, `src/core/units.ts` (`traitsOf`), `src/core/content.ts`, `src/core/battle/simulate.ts`,
`src/content/traits.ts`, the character files, `src/tools/factions.ts`, `src/ui/components/info.tsx`,
`src/ui/theme.ts`, `src/tools/genAssets.ts` and `src/assets/traits/`.

## Requirements

- AC-1: every player unit counts toward its faction and its class; evolutions keep both.
- AC-2: team-wide bonuses reach units outside the trait; `memberStats`/`memberTriggers` reach only members.
- AC-3: every trait tier is inside its budget band (`npm run factions`); bot win rate 25 to 40%.
- AC-4: unit cards and tooltips show the class; the synergy list shows class bonuses with their icons.

## Ratify

Recorded by /develop on the user's "go with your recommendations". Run `/architect classes` to deliberate.
