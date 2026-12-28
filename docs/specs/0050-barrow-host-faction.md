# 0050. The Barrow Host faction

**Date**: 2026-12-02
**Status**: Accepted. Amended 2026-12-28: the top tier is 6+, not 7+ (`docs/PLAN.md`).

## Summary

A fourth faction, the Barrow Host: the restless dead. Their specialty is death and summons, wide and cheap:
losing units feeds them. Their trait, Unrest, raises the first ally to fall each fight as a skeleton (a
sword and shield guard for a melee unit, an archer for a ranged one); with 7 or more Barrow Host units, the
first two rise and every skeleton is tougher. This spec ships the faction with three lines so the trait works
from the first shop: the Barrow Wight (common, drains life), the Gravedigger (common, raises minions from the
dead) and the Bone Archer (rare, its marked victims rise on your side). Three more lines follow in their own
specs.

## Context

Three factions have 6 lines each. You chose the Barrow Host as the fourth. The faction builder skill
(`.agents/skills/faction-builder/SKILL.md`) asks for a trait shape no other faction uses (Templars: ladder 2+
and 4+; Empire: pact, exactly 3; Northmen: parity); you chose **deep, 3+ and 7+**. Traits count distinct unit
ids and never summons, so two lines could not reach 3+ with 1★ units: you added a second common. The
character builder's faction rules ask for 6 lines in the end, at least 1 common, one specialty. KayKit
skeleton bodies exist in the project; skeleton units still need their own `looks.figure` (skull head,
`head: 'own'`) for the figure tests. Summons today get base stats and are never counted for a win.

## Requirements

**User stories**:
- As a player, I want a faction that turns losses into strength, so a bad trade still pays.
- As a player, I want a wide, cheap faction that fills the board.

**Acceptance criteria**:
- **AC-1**: Faction `barrow` ("The Barrow Host") as a `TraitDef` in `src/content/traits.ts`, `kind: 'faction'`,
  tiers `atLeast` 3 and 7, a blurb; a colour in `factionColors` (`src/ui/theme.ts`); an emblem in
  `src/tools/genAssets.ts` (then `npm run assets`); an entry in `FACTION_LOOKS` (`src/art/factionLooks.ts`:
  marks bone pale and grave green, never a fur pelt or bright plate, and no other faction's marks); shown in
  the library's Factions tab.
- **AC-2**: Unrest, 3+: the first non-summon unit of your team to really die each fight (in `die()`, after
  any `onDeath` revive; a ward, catch or last stand save is not a death; battle end shutdowns never count)
  rises as a skeleton on your side: `risen_guard` (sword and shield, Vanguard) if it had range 1,
  `risen_archer` (bow, Marksman) if range 2 or more. One counter per team, set from the highest Barrow tier
  met at battle start (1 at 3+, 2 at 7+), counting down per rise. Deaths on one tick are taken in the order
  `die()` runs. Placement: the existing summon placement anchored on the fallen's cell (free by then); on a
  full board nothing rises and the counter is kept. It works in overtime too. It works for an enemy Barrow
  team the same way.
- **AC-3**: Unrest, 7+: two rise, and every risen skeleton and minion on your side gets +40% health and attack
  damage (tuned).
- **AC-4**: Risen and minions are summons (`pool: 'summon'`) with fixed stats (not scaled by act or the
  fallen). They belong to no faction (never feed a trait), never rise again, and never decide a fight (as all
  summons). Event `risen { tick, uid, from }` (`from` the fallen's uid, or the Gravedigger's) for the view
  (bones pulling together from the ground), sound, battle meter and history.
- **AC-5**: Barrow Wight line (common): `barrow_wight` (1★, cost 1) → `grave_wight` (2★, cost 4) →
  `wight_lord` (3★, cost 12, `lineEnds`). Class `blade`, style `dps`, melee. Passive Drain: a new stat
  `lifeSteal`: his basic attacks heal him for that % of the damage they deal (after shields), doubled while
  the target is under half health (starting 15 / 20 / 25%). No item grants it. Active Chill Touch: a physical
  blow (starting 90 / 180 / 340) and the target's attack damage −20% for 3s.
- **AC-6**: Gravedigger line (common): `gravedigger` (1★, cost 1) → `bone_collector` (2★, cost 4) →
  `ossuary_keeper` (3★, cost 12, `lineEnds`). Class `mystic`, styles `summoner` then `support`, range 3.
  Passive Grave Robber: each time a non-summon unit (either side) dies within 2 cells of him, he raises a
  `risen_minion` (a weak melee skeleton) beside the dead, up to 2 / 3 / 4 of his minions alive at once.
  Active Dig: raises one `risen_minion` beside him (under the same cap).
- **AC-7**: Bone Archer line (rare): `bone_archer` (1★, cost 2) → `deadeye` (2★, cost 6) → `wraith_archer`
  (3★, cost 16, `lineEnds`). Class `marksman`, style `dps`, range 4, projectile `bolt` (an arrow). Passive
  Grave Mark: each basic attack hit puts a zero damage `grave_mark` on the enemy for 4s; an enemy that dies
  while marked rises on its cell as a `risen_archer` on his side, while he lives; never a summon, a boss or an
  already risen unit; at most 1 / 2 / 3 living risen from his marks. Active Volley of Bones: an arrow at each
  of the 3 nearest enemies (starting 70 / 140 / 260 physical), each marked.
- **AC-8**: Looks: every unit on KayKit skeleton bodies (`Skeleton_Warrior`, `Skeleton_Rogue`,
  `Skeleton_Mage`, `Skeleton_Minion`) with its own `looks.figure` (`head: 'own'`) and a unique build, garb and
  props, so the figure tests hold (silhouette per faction pool, evolutions differ, capes from 2★, gilded 3★);
  a pixel sprite per unit with the Barrow mark. Wights: `Skeleton_Mage` hooded; Gravediggers:
  `Skeleton_Minion` with a spade; Bone Archers: `Skeleton_Rogue` with a bow; risen guard `Skeleton_Warrior`
  with sword and shield; risen archer `Skeleton_Rogue` with a bow; risen minion `Skeleton_Minion` with a blade.
- **AC-9**: Pools: the three lines join the run pool (at the existing commons and rares odds) and the enemy
  battle pools of acts 1 and 2. Legendary and unique odds are unchanged.
- **AC-10**: Tooltips use `{...}` tokens only.
- **AC-11**: Balance: `npm run factions` shows Barrow 3+ in the at least band (3 to 5.5% per slot); 7+ is
  reported unmeasurable until enough lines exist (the tool must not crash on it); each star steps at least
  +100% (`npm run stars`), peers within ±0.3; `sim` before and after in `docs/PLAN.md`. Tests updated:
  `tests/content.test.ts` (faction count 3 → 4, per faction roster, the factions list), `tests/figures.test.ts`,
  `tests/factionLooks.test.ts`, `tests/sprites.test.ts`, `tests/looks.test.ts`, `tests/characters.test.ts`, plus
  `tests/barrow.test.ts` for the mechanics.

## Options considered

### Option 1: Faction plus three lines (chosen)
**Pros**: the trait works from the first shop; wide and cheap from day one. **Cons**: a bigger first build.

### Option 2: Faction plus two lines
**Pros**: smaller. **Cons**: 3+ unreachable with 1★ units, 7+ impossible.

### Option 3: Lower tiers (2+, 5+)
**Pros**: playable with two lines. **Cons**: closer tiers than the deep shape asks.

## Decision

**Chosen option**: Option 1.

**Implementation skills**: `faction-builder` (`.agents/skills/faction-builder/`), `character-builder`
(`.agents/skills/character-builder/`)

## Rationale

Death as a resource is the one identity no faction has, and the engine already has most of the pieces
(summons, death events, skeleton bodies). Deep 3+ / 7+ fits a horde: easy to dip into, a big payoff for going
all in. Rising in `die()` after revives, with a per team counter, keeps the rule exact and deterministic. Fixed
skeleton stats were your call; the 7+ bonus is the lever that keeps them relevant late.

## Feature design

**Data model sketch**:
- `TraitDef` `barrow`, tiers with a new engine read field `rise?: { count: number; skeletonBonusPct?: number }`;
  units `risen_guard`, `risen_archer`, `risen_minion` (`pool: 'summon'`, no faction trait membership).
- Battle state: per team `risesLeft`, per unit `risenFrom` (uid or null), `riser` (the archer or digger that
  raised it, or null).
- New stat `lifeSteal` (default 0; `Stats`, defaults, stat labels, stat panel).
- Grave Mark: a zero damage `dot` with id `grave_mark`; passive field `graveMark?: { maxRisen: Scalar }`.
- Gravedigger: passive field `graveRobber?: { radius: number; maxMinions: Scalar }`; Dig: the existing `summon`
  effect, capped by the same count.

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Unrest | how many rise | `risesLeft` from the highest tier met at battle start |
| Unrest | which skeleton | the fallen's `range` |
| Unrest | where | summon placement anchored on the fallen's cell |
| Skeleton bonus | % | the 7+ tier's `skeletonBonusPct` |
| Drain | heal | damage dealt after shields × `lifeSteal`, ×2 if the target is under half health |
| Grave Mark | cap | living units with `riser` = this archer, against `maxRisen` |
| Grave Robber | cap | living minions with `riser` = this digger, against `maxMinions` |

**Key invariants**: a unit rises at most once; a risen unit never rises; only `die()` deaths after revives
count; summons never change the winner; `src/core` stays pure and deterministic.

**Security model**: none.

**Critical test scenarios**:
- Unrest: with 3 Barrow units the first ally to die rises (guard for melee, archer for ranged), the second
  does not; a ward save raises nothing; a full board raises nothing and keeps the counter, verifies **AC-2**.
- 7+ (with a patched roster in the test): two rise, skeletons tougher, verifies **AC-3**.
- Drain heals, doubled under half health, verifies **AC-5**.
- Grave Robber: a death within 2 cells raises a minion, the cap holds, verifies **AC-6**.
- Grave Mark: a marked enemy's death raises an archer on his side; a boss or summon never; the cap holds,
  verifies **AC-7**.

## Build plan

1. Engine: `lifeSteal`; the rise hook in `die()` with the per team counter, placement, `risen` event, the 7+
   bonus; tests, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**.
2. Engine: Grave Mark and Grave Robber (death hooks, caps); tests, satisfies **AC-6**, **AC-7**.
3. Content: trait, three risen units, three lines; tokens; registration; roster tests; satisfies **AC-1**,
   **AC-5** to **AC-7**, **AC-10**.
4. Looks: colour, emblem, faction looks entry, skeleton figures and sprites, the rising effect, sound and
   meter for `risen`; satisfies **AC-1**, **AC-4**, **AC-8**.
5. Pools and balance: run and enemy pools, factions, stars, sim before and after, tune, record; satisfies
   **AC-9**, **AC-11**.

## Consequences

**Positive**: a fourth faction with a new shape and identity. **Negative**: more bodies on the board (watch
battle length and crowding); a large first build. **Neutral**: classes and items apply unchanged.

## Follow-up

- [ ] Three more Barrow Host lines (a rare, a unique, a legendary), each through `/architect`.
- [ ] Measure the 7+ tier once enough lines exist.

## Assumptions to ratify

- Faction id `barrow`; skeleton bonus +40%; Drain 15 / 20 / 25% doubled; Chill Touch −20% for 3s; Grave Mark
  4s, cap 1 / 2 / 3; Grave Robber 2 cells, cap 2 / 3 / 4; Dig as the Gravedigger's active: starting points.
- Fixed skeleton stats (your call); costs follow the other lines (common 4 / 12, rare 6 / 16).
