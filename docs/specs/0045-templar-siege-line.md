# 0045. The Templar siege line

**Date**: 2026-12-02
**Status**: Accepted

## Summary

The Templars get their first unique line, and it is not a person but a machine: Ballista, then
Catapult, then Trebuchet. It never moves, can shoot anywhere on the board, and fires rarely but hits
very hard: the Ballista's bolt goes through every enemy in a line, the Catapult's stone hits the target
and the cells around it, and the Trebuchet's stone covers two cells around and is marked on the ground
before it lands. Its weakness is closeness: it cannot hit an enemy standing next to it, and it is
fragile, so it needs Templar plate in front of it.

## Context

Templars have four lines, all common or rare and all cost 1 or 2: no unique, no legendary, the lowest
power ceiling of the three factions (2026-12-02 review). Their 1★ units sit at the bottom of the bot
win rates (Foot Archer 49%, Monk 49.5%, Squire 50%). Their identity reads "plate and faith: they hold
the line while the crossbows punch through". A siege engine behind that line is the natural unique.

You chose the machine over a crew figure, and want every line to carry a real mechanic, not flat
numbers (your standing rule). The project has no siege models (KayKit and Quaternius carry none), so the
art is new work. The character builder skill (`.agents/skills/character-builder/SKILL.md`) governs the
files, tests and balance gate; the Rune Carver line (spec 0040) is the closest unique example.

## Requirements

**User stories**:
- As a player, I want a Templar unique that rewards building a front line, so plate and artillery
  become a real Templar plan.
- As a player, I want a unit whose placement matters: keep it far back and guarded, and spread your own
  units against an enemy one.

**Acceptance criteria**:
- **AC-1**: Three units in `src/content/characters/templars/`: `ballista` (1★, unique, `cost` 3),
  `catapult` (2★, `cost` 6), `trebuchet` (3★, `cost` 16, `lineEnds`). `cost` is the one value used for
  price, worth and enemy budgets (`unitValue`). Templars, class `marksman`, style `dps` then `disabler`,
  offered at the unique odds already in `rarityOdds`; enemies may field them like any unit.
- **AC-2**: Immobile: move speed 0. It never walks, and pushes, pulls and knockbacks leave it in place
  (the engine already skips forced moves for move speed 0).
- **AC-3**: Range: it can hit any enemy on the board at 2 cells or more (Chebyshev distance; `range` is
  the board width, `minRange` 2). One rule, `canHit(owner, target)`, is used by every place that picks
  or keeps a target (the act loop, reach lists, single picks, the cast gate), so an enemy that walks up
  next to it is dropped as its target, and there is no fallback to the nearest enemy. A taunt from an
  enemy it cannot hit is ignored. With no enemy it can hit, it stands idle; a ready ability waits.
  Changed 2026-12-11: when every enemy is closer than `minRange`, it fires at them point blank.
- **AC-3b**: Mana: the normal mana per attack it fires, plus mana when it is hit, like every unit.
- **AC-4**: Aim: every shot picks a new random enemy it can hit, from the battle's seeded `Rng` (its
  target is cleared after each shot). A unit hidden from it (stealth) cannot be picked; areas and lines
  still hit hidden units, as areas do today.
- **AC-4b**: Slow turn: it turns toward each new target before firing, with the existing turn rule
  (`turnToward`, `stats.turnSpeed`), set low and slower with each star (starting near 120, 90 and 60
  degrees per second, tuned by the tools). Only its top turns; its base stays put (spec 0047).
- **AC-5**: Attack, slow and heavy (starting pace one shot about every 3s, tuned by the tools):
  - Ballista: a bolt from it through the target to the board's edge; every enemy on that line takes the
    full damage.
  - Catapult: a stone on the target; the target and every enemy within 1 cell take the damage.
  - Trebuchet: the target cell and every cell within 2 are marked on the ground; 1s later every enemy
    standing in the marked area takes the damage. Enemies can walk out of it; the mark shows where.
  - Bolt line: a line one cell wide, from the cell after the machine through the target cell to the
    board edge (the cells a straight line from cell centre to cell centre crosses); never cells behind it.
  - Line and splash resolve where the target stood when the shot was fired, after a flight time capped
    at the normal ranged windup plus 0.5s. Each enemy hit gets its own damage roll, crit and dodge (forest
    dodge applies to the attack); `onAttack` effects fire once per shot, `onAttackHit` and lifesteal per
    enemy hit; damage reflected by victims (thorns, `reflectBlocked`) does not reach it from beyond 1
    cell.
- **AC-6**: Ability (mana), one trick per machine:
  - Ballista, Pinning Bolt: a bolt along the same kind of line; the enemy on it nearest the machine is
    also rooted for 2s.
  - Catapult, Scatter Shot: three stones on three random enemies it can hit (repeats allowed when fewer
    than three), each a separate ability hit on its target only, each with its own roll and crit.
  - Trebuchet, Great Stone: a marked strike like its attack (2 cells around, 1s warning), stronger, and it
    stuns every enemy it hits for 1.5s.
- **AC-7**: Fragile: health and armor are low for its worth; the balance tools set the exact numbers.
- **AC-8**: Looks: each star is its own machine sculpted in the forge (spec 0024) on the machine
  rig (spec 0047, built first: rigid parts with hinges and their own motion keys), and that forged model
  is what battle shows: ballista,
  catapult, trebuchet, growing in size, with a Templar mark (a white banner with the red cross). Its
  materials go through the ink patch (`INK`). The firing part moves on each shot (bow string, catapult
  arm, trebuchet arm). No hand drawn sprite; the banner is the Templar mark the faction looks check
  reads. Machines are exempt from the human figure and face tests by one
  narrow rule (units whose look is a machine rig), never by listing ids.
- **AC-8b**: Battle view and report: ground marks for a pending strike, the boulder arc, a beam for the
  bolt line; `strikeMarked` and `strikeLanded` handled by the view and the battle report; the unit card
  and shop tooltip show the minimum range.
- **AC-9**: Tooltips use `{...}` tokens only, no typed numbers, including the minimum range and the
  warning time.
- **AC-9b**: Strikes: the marked cells are fixed when marked; a strike skips lifted units (spec 0044);
  its timer runs even if the machine is stunned; a strike still pending when the battle ends never lands.
- **AC-10**: Balance: each star steps over the last by at least +100% (`npm run stars`, which plays real
  battles, so line and splash count as they land); the line sits
  inside the unique band of the rarity ladder; `npm run sim -- --runs 500`, `factions` and `evolutions`
  are run before and after and recorded in `docs/PLAN.md`.

## Options considered

### Option 1: A crew figure beside a machine prop
A Templar engineer built from the human kit, with the machine as a large prop. Reuses the character
engine and every figure test. **Pros**: least new art; faction and face checks apply as they are.
**Cons**: the person is the unit, the machine is decoration; weaker silhouette on the board.

### Option 2: The machine itself is the unit (chosen)
The unit is the ballista, catapult or trebuchet, sculpted in the forge. **Pros**: a unique silhouette no
other faction has; the line reads at a glance. **Cons**: the forge only has a human skeleton today (`src/forge/rig.ts`), so a machine
rig is a separate spec and build that must land first (spec 0047); the human figure and face tests need
a narrow exception for machines.

### Option 3: Built in code from plain shapes
Boxes and cylinders in `src/render3d`. **Pros**: quickest. **Cons**: plainer than the forge; you chose
the forge.

## Decision

**Chosen option**: Option 2: the machine is the unit, sculpted in the forge.

**Implementation skills**: `character-builder` (`.agents/skills/character-builder/`)

## Rationale

The machine as the unit is what makes the line memorable, and the forge was built for exactly this:
shapes the kits do not have. Immobility plus whole board range gives it a strong, clear role, and the
two weaknesses you asked for (minimum range and fragility) give the enemy a clear answer: reach it. The
random aim keeps it from deleting the same back line carry every fight, which an aim at the farthest
enemy would do. One trick per machine keeps each evolution feeling new, as the Valkyrie line did.

## Feature design

**Data model sketch**:
- `CharacterDef` × 3 (content data, no storage). `stats.moveSpeed: 0`, `stats.range` set to the board
  width (read from config, not typed as 8), new `stats.minRange: 2`.
- New stat `minRange` (default 0 in `config.battle.defaultStats`, added to `Stats`, the stat panel and
  tooltips): the closest distance its attack and single picks may reach. Items never change it; range
  items do not push range past the board width.
- New basic attack shape on `CharacterDef`: `attackShape?: { kind: 'line' } | { kind: 'splash'; radius:
  Scalar; delaySec?: Scalar }`. Absent: a normal single hit.
- New effect target kind `line` (from the owner through the chosen target to the board edge, enemies
  only) for Pinning Bolt; `first: true` picks only the first enemy on it for the root step.
- New effect `strike`: `{ radius, delaySec, effects }`: marks cells now, applies `effects` to every
  enemy in them after the delay. It lands even if the owner dies meanwhile (the stone is in the air).
- New battle events: `strikeMarked { tick, uid, cells, landTick }` and `strikeLanded { tick, uid }`.

**State transitions**: a strike: marked → landed (always lands, even if the owner died meanwhile).

**API surface** (engine functions, not endpoints):
| Function | Inputs | Output | Errors |
|---|---|---|---|
| `canHit(owner, target)` | distance, `minRange`, `range` | boolean | none |
| `lineCells(from, through)` | two cells | cells to the board edge, Bresenham order | none |
| `strike(owner, center, radius, delay, effects)` | | marks now, resolves at `landTick` | none |

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Aim | which enemy | seeded battle `Rng`, among enemies `canHit` allows |
| Bolt line | the cells hit | `lineCells` from owner through target |
| Splash | who is hit | target cell plus Chebyshev radius (`attackShape.radius`) |
| Trebuchet warning | landing tick | `delaySec` × ticks per second |
| Pace and damage | numbers | character data, tuned with `stars`, `sim` |

**Key invariants**:
- It never changes cell during a fight.
- It never *targets* an enemy at distance 1 with its attack or ability (a line or a strike's area may
  still hit an adjacent enemy that stands in it).
- A strike lands exactly `delaySec` after it is marked, on whoever stands in it then.
- `src/core` stays pure: aim and scatter use the seeded `Rng` only.

**Security model**: none (single player, no data).

**Critical test scenarios**:
- Happy path: a Ballista hits all three enemies standing in a line behind its target, verifies **AC-5**.
- Minimum range: an enemy next to it is never targeted; with only that enemy left it stays idle,
  verifies **AC-3**.
- Immobile: a knockback leaves it on its cell, verifies **AC-2**.
- Trebuchet: an enemy that leaves the marked area before landing takes nothing, verifies **AC-5**.
- Abilities: Pinning Bolt roots only the first enemy; Scatter Shot hits three; Great Stone stuns, verifies
  **AC-6**.
- Target drop: an enemy that walks next to it stops being its target; an adjacent taunt is ignored,
  verifies **AC-3**.
- Stalemate: a battle where only adjacent enemies are left still ends (overtime), verifies **AC-3**.
- Determinism: the same seed gives the same events, verifies **AC-4**.
- Strikes: a lifted unit in the area takes nothing; a strike pending at battle end never lands,
  verifies **AC-9b**.

## Build plan

0. Prerequisite: the forge machine rig (spec 0047) is built first,
   satisfies **AC-8**.
1. Engine: `minRange` stat, `canHit`, random aim within range, move speed 0 idle, slow turn speed;
   tests, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-4b**.
2. Engine: `attackShape` line and splash for basic attacks, `line` target kind; tests, satisfies **AC-5**,
   **AC-6**.
3. Engine: `strike` effect with delay, its events, and the delayed splash attack; tests, satisfies
   **AC-5**, **AC-6**.
4. Content: the three character files with stats, abilities and `{...}` tooltips; register them; roster
   tests, satisfies **AC-1**, **AC-6**, **AC-7**, **AC-9**.
5. Art: forge sculpts and keyed firing motion for the three machines (added to `SCULPT_PILOT`), strike
   marks on the ground and the boulder arc in `BattleView3D`, satisfies **AC-8**, **AC-5**.
6. Art: the exception for machines in the human figure and face tests (built in spec 0047), satisfies
   **AC-8**.
7. Balance: `stars`, `evolutions`, `factions`, `sim` before and after, tune, record in `docs/PLAN.md`,
   satisfies **AC-10**.

## Consequences

**Positive**:
- Templars get a unique and a real plan: plate in front, artillery behind.
- Spacing your own units matters against an enemy Catapult or Trebuchet.

**Negative / tradeoffs**:
- The most new engine work of any line so far (minimum range, attack shapes, delayed strikes).
- Machines step outside the human figure tests; the exception must stay narrow.
- Random aim makes single fights swingier.

**Neutral**:
- The forge gets its first non human models.

## Follow-up

- [x] Forge machine rig: spec 0047 (blocks this line's art).
- [ ] A third Templar trait tier at 6, once Templars have six lines.
- [ ] Watch enemy siege machines in playtests: shelling from across the board may feel unfair early.

## Assumptions to ratify

- Minimum range 2 and board wide range 8; random aim excludes stealthed enemies.
- A strike in the air still lands if the machine dies.
- Starting pace about one shot every 3s, Pinning Bolt root 2s, Great Stone stun 1.5s, warning 1s:
  tuned by the tools, recorded in `docs/PLAN.md`.
- Templar mark on the machines: a white banner with a red cross.
