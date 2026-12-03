# 0055. Stacking ailments: fire, frost, poison and bleed

**Date**: 2026-12-03
**Status**: Accepted

## Summary

Every damage over time effect (an "ailment") becomes one of four elements: fire, frost, poison or
bleed. Each element builds up in stacks on its target, up to a cap, and every stack adds damage. Frost
and poison stacks also slow the target, and bleed hurts twice as much while the target is moving.
Today each unit writes its own variant with its own name and rules, so ailments from two units don't
add up and the same word means different things. After the engine change, every unit that applies an
ailment is rebalanced with the battle runs from the unit review.

## Context

Today an ailment is the `dot` effect in `src/core/battle/simulate.ts`. A target holds one ailment per
`id`. A second application of the same `id` only extends its length and keeps the stronger damage,
so two units burning the same target add nothing. Only the Priest's burn stacks, through a per effect
`stacks` flag. The four elements in `src/content/elements.ts` (fire, poison, frost, bleed) are used
by 13 units, but about 20 more write ailments by hand under their own names: `chill` (Raider line,
Brynhild, the Northmen trait under the id `frost`), `winter` (Ice Priest line), `plague` (Plague
line), the Scout's `frost`, the Priest's `burn`. Three different "frost" slows exist with different
numbers. An item (`frostfang` style, `chill`, in `src/content/items.ts`) applies a `chill` buff that
is not an ailment at all.

Two rules are hard to read in play. Bleed deals damage only per cell moved, so it does nothing to a
target that stands still and hundreds to one that is knocked back. Ailments pulse on a shared battle
clock every half second, so the first pulse lands anywhere from 0 to 0.5s after it is applied.

Two statuses use the `dot` effect without being ailments: `grave_mark` (Bone Archer line, 0 damage,
a marked enemy that dies rises as a skeleton) and `hobbled` (the Foot Archer's Stand Off, a 50% move
slow for 2s).

Several mechanics read ailment ids: `chilled()` and `breakChill()` (Hew, `vsChilledPct`) look for
`frost`, `chill` or `winter`; Corpse Burst reads `plague`; Grave Mark reads `grave_mark`; spreading
fire jumps on death. The battle view (`src/render3d/BattleView3D.ts`) tints, shivers and labels units
by status id, and `src/art/spellLook.ts` and `src/art/reaction.ts` map ids to effects. Balance is
checked with numbers (`AGENTS.md`): every affected unit has to be measured before and after.

## Requirements

**User stories**:
- As a player, I want each element to mean one thing everywhere, so I can read a fight and plan around it.
- As a player, I want ailments from several of my units to add up, so a team built around one element pays off.
- As the designer, I want the element rules tuned in one place, so a change applies to every unit.

**Acceptance criteria**:
- **AC-1**: Only four ailments exist: fire, frost, poison, bleed. `chill`, `winter`, the Northmen
  trait's chill and the `chill` item fold into frost; `plague` folds into poison and keeps its burst
  on death; the Priest's burn is fire; `hobbled` becomes 6 frost stacks. No unit, trait or item
  applies any other ailment id.
- **AC-2**: Each element is one shared pile of stacks per target. Every application adds 1 stack by
  default, or `stacks: n` when the effect sets it, up to the element's cap.
- **AC-3**: Every stack deals the damage per second of the effect that applied it (with that
  applier's ability power, fixed when it lands) and credits that applier for its damage and kills.
- **AC-4**: Every application resets the pile's timer to the element's fixed length. When the timer
  runs out, all stacks drop together.
- **AC-5**: At the cap, a new application resets the timer, and replaces the weakest stack when it
  is stronger. The count stays at the cap.
- **AC-6**: Fire: cap 5, magic damage, 3s. Frost: cap 6, magic damage, 3s, each stack −5% attack
  speed and −8% move speed. Poison: cap 12, magic damage, 4s, each stack −1% attack speed and −3%
  move speed. Bleed: cap 5, physical damage, 4s.
- **AC-7**: Bleed deals double damage on any pulse while its target is travelling between cells
  (walking, knocked back, pulled, dashing, leaping).
- **AC-8**: A pile pulses every 0.5s, counted from its first stack, for half its damage per second;
  armor or magic resist reduces it as today. An untouchable unit's pile holds its timer as today.
- **AC-9**: The Northmen trait adds 1 frost stack per attack at every tier; its tiers differ in damage
  per stack (15 / 35 / 55).
- **AC-10**: Frost based rules (`chilled`, Hew's `breakChill`, `vsChilledPct`, Shatter, Fimbul's
  execute, `winterPulse`) read the frost pile; a target counts as chilled at 3 or more frost stacks
  (config `chilledAt`). `targetHas` and `carries()` read piles by element. Corpse Burst spreads the
  dying target's poison stacks; spreading fire moves the fire stacks, each at a fresh timer. Spread
  stacks merge into the receiver's pile up to its cap (replacing weaker ones), keep their original
  source even when it is dead, and never burst or spread again.
- **AC-11**: `grave_mark` is a plain status with no damage and no stacks, and works as today.
- **AC-12**: The battle view shows each element on a unit with its stack count (for example frost ×4).
  The `statusApplied` event carries the new count.
- **AC-13**: Tooltips read every ailment number from data through tokens: damage per stack, stacks
  added, cap, length and the per stack slow.
- **AC-14**: Every unit, trait and item that applies an ailment is measured before and after with
  the unit review battle runs (3v3, 6v6, 10v10, 11v11, 10,000 battles per unit) and `npm run stars`,
  and tuned until each stays within its peers' spread and every evolution step stays at or over the
  floor. The before and after go in `docs/PLAN.md`.

## Options considered

### Option 1: Fix in place

Keep one ailment per id, add stacking per effect where wanted, rename the variants.

**Pros**:
- Smallest engine change.

**Cons**:
- Stacking stays a per unit choice, so elements keep meaning different things.
- Ailments from different units still don't add up.

### Option 2: Shared element piles with stacks (chosen)

Replace per id ailments with one pile per element per target, with element rules in config.

**Pros**:
- One rule per element, tuned in one place; teams that share an element add up.
- Fixes the bleed and pulse clock oddities on the way.

**Cons**:
- Every ailment unit changes power and needs rebalancing.
- More engine state per unit (a list of stacks instead of one value).

### Option 3: Stacks per applier

Each applier keeps its own pile on the target.

**Pros**:
- No unit's stacks can push another's out.

**Cons**:
- A team doesn't build one pile together, which was your goal.
- Many small piles are hard to show and read.

## Decision

**Chosen option**: Option 2: Shared element piles with stacks.

Every ailment becomes a stack in one shared pile per element per target, with the caps, lengths and
slows fixed per element in config, as decided with you on 2026-12-03.

## Rationale

Your goal was a clear identity per element and ailments that add up across a team. Only a shared pile
with element rules in one place gives both: per effect flags (Option 1) leave every unit free to
drift, and per applier piles (Option 3) keep teams from building together. The cost is a full
rebalance, which the unit review tooling now makes measurable rather than a guess.

Two calls were yours to make and went to the recommended picks: frost is the strongest slow (−48%
move at 6 stacks against poison's −36% at 12), and the timer length is fixed per element so every
tooltip and every fight reads the same. The rest below are my calls:

- **Each stack keeps its applier's damage**, not a fixed element damage. The per unit numbers stay the
  balance lever, and a 3★ unit still burns harder than a 1★. Runner up: a fixed damage per element
  and star, which would make every fire unit identical.
- **A pile's pulse clock starts at its first stack**, so the first pulse is always 0.5s after
  application. Runner up: the shared battle clock (today), which makes the first pulse random.
- **One damage event per applier per pulse**, summing that applier's stacks, so the kill credit and
  the damage numbers stay per unit without one event per stack.
- **Spreading and bursting keep the stack count** at a fresh timer, so Corpse Burst and spreading fire
  keep their punch. Runner up: spread a single stack, which would gut the Plague line. Copied stacks
  never burst or spread again, so one death cannot chain across the board.
- **Chilled starts at 3 frost stacks**, so Hew, Shatter and Fimbul's execute need real frost
  investment rather than one stray hit. Runner up: any stack, which makes them near free.
- **A pile spreads or bursts if any of its stacks asked to**, using the largest burst radius among them.
- **Ties at the cap**: the oldest of the weakest stacks goes, and the new stack credits its own applier.
- **A pulse that kills** is dealt per applier in the order their first stack landed, so the first one
  to empty the target's health gets the kill (deterministic).
- **Stacks per application is flat** (scales with level only); ability power scales the damage.
- **Cross check (2026-12-03)**: an independent pass found the gaps these last points close, plus the
  consumers listed under Feature design.
- **The `chill` item becomes frost stacks** (2 per ability hit, tuned in the rebalance). It is the last
  "chill" left and would otherwise be a fifth slow.

## Feature design

**Data model sketch** (battle state, in memory only):

- `AilmentElement`: `'fire' | 'frost' | 'poison' | 'bleed'`.
- Config (`src/content/config.ts`, `ailments`): per element `{ cap, durationSec, damageType,
  perStack: { attackSpeed, moveSpeed } }`. Fire `{5, 3, magic, 0/0}`, frost `{6, 3, magic, −5/−8}`,
  poison `{12, 4, magic, −1/−3}`, bleed `{5, 4, physical, 0/0}`; bleed adds `movingMult: 2`; frost
  adds `chilledAt: 3`.
- Effect (`src/core/effects/types.ts`): `{ type: 'ailment', element, dps: Amount, stacks?: Scalar,
  spreads?: boolean, burst?: number }`. It replaces the `dot` effect for damage; the fields `id`,
  `durationSec`, `damageType`, `stats`, `onMove`, `stacks` (as a flag) and `maxStacks` go away. The
  heal over time (`hot`) is unchanged.
- Unit state: `piles: Map<AilmentElement, Pile>`; `Pile { stacks: { source: Unit; perPulse: number }[];
  until: number; nextPulse: number; spreads: boolean; burst: number }`.
- `grave_mark`: a plain entry in `statuses` with an end tick and a source, not a pile; it shifts on
  pauses like other timed statuses.
- Heal over time (`hot`) keeps its own list (today it shares `u.dots` with `heal: true`).
- `travelUntil` on the unit: set to the arrive tick wherever `unitMoved` is emitted (walk, knockback,
  pull, dash, leap, airtime included). The per cell bleed loop in `moved()` is deleted.
- Pauses (lifted, down, last stand, untouchable): shift a pile's `until` and `nextPulse` together.
- Stat recompute runs whenever a pile's count changes: apply, spread, expiry, death, `breakChill`,
  revive (which clears piles). A replacement at the cap keeps the count and skips it.
- `statusEnded` fires once per pile, on expiry, death, revive or break.
- Fixed element order for every loop: fire, frost, poison, bleed (never iterate the Map).

**State transitions** (one pile):
empty → 1..cap stacks (each application adds, resets `until`) → at cap (applications reset `until`,
replace the weakest stack when stronger) → empty when `until` passes, or on death, or when Hew breaks
frost.

**Interface surface** (engine and content, no network API):

| Piece | Change |
|---|---|
| `ailment` effect | new; applies stacks per AC-2 to AC-5 |
| `src/content/elements.ts` helpers | `fire`, `frost`, `poison`, `bleed`, `spreadingFire` return `ailment` effects; take `dps` and optional `stacks` only |
| `statusApplied` / `statusEnded` events | `status` is the element; `statusApplied` gains `stacks: number` |
| `chilled()`, `breakChill()`, Corpse Burst, Grave Mark, spreading fire | read piles or the mark per AC-10, AC-11 |
| `src/core/text.ts` tokens | resolve `{…}` for element cap, length and per stack slow from config, and stacks and damage from the effect |
| Battle view, `spellLook`, `reaction`, `castFx`, audio, `forge/model.ts` | map the four elements (`burn` becomes `fire`); show the count; slow tint and shiver scale with frost count; drop `chill`, `winter`, `plague`, `hobbled` |
| `winterPulse`, `targetHas`, `carries()` | take or read frost / element piles |
| Northmen trait | an attack hit trigger carrying a 1 stack frost `ailment` |
| `chill` item | `stacks: 2` frost per ability hit |
| `src/core/text.ts` config tokens | new namespace, e.g. `{ailment.frost.cap}`, `{ailment.poison.perStack.moveSpeed}` |

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Apply | stacks added | effect `stacks`, default 1 |
| Apply | damage per stack | effect `dps` with the applier's ability power at that moment |
| Apply | cap, length | config `ailments[element]` |
| Pulse | damage dealt | sum of `perPulse` per applier, ×2 for bleed while the target travels |
| Pulse | "travelling" | the unit is between a move's start tick and its arrive tick (`unitMoved`, knockback, pull, dash, leap) |
| Recompute stats | slow | `stacks.length` × config `perStack` |
| Spread / burst | stacks moved | the dying unit's pile, same `perPulse` and sources, fresh timer |
| View | count shown | `statusApplied.stacks` |

**Key invariants**:
- A pile never holds more than its cap, and every stack has a source.
- Only the four elements exist as ailments; `src/core` stays pure and deterministic.
- A slow comes only from a frost or poison pile's count (no per effect slow on ailments).
- Every tooltip number is a token.

**Security model**: not applicable (single player, local engine).

**Critical test scenarios**:
- Two units fire the same target: the pile holds both stacks and each unit is credited, verifies **AC-2**, **AC-3**.
- Fire at cap 5: a sixth application resets the timer; a stronger one replaces the weakest, verifies **AC-4**, **AC-5**.
- Frost at 6 stacks: the target has −30% attack speed and −48% move speed; at expiry all lift at once, verifies **AC-6**, **AC-4**.
- Bleed on a standing target deals its damage; on a knocked back target the pulses in flight double, verifies **AC-7**.
- First pulse lands exactly 0.5s after the first stack, verifies **AC-8**.
- A Northmen team at tier 2 builds frost per attack with 15 damage per stack, verifies **AC-9**.
- A plagued target dies: neighbours get its poison stacks, and the copies don't burst again when a neighbour dies; Hew clears frost; Grave Mark still raises, verifies **AC-10**, **AC-11**.
- Hew's bonus applies at 3 frost stacks and not at 2, verifies **AC-10**.
- Two appliers in a pulse that kills: the earlier applier gets the kill, verifies **AC-3**.
- No content file applies an ailment id outside the four, verifies **AC-1**.

## Build plan

1. Add `ailments` to config and the `ailment` effect type; the pile state, apply (stack, cap, replace
   weakest, timer reset), the per pile pulse with bleed's moving double, and the slow from counts in
   `recompute`, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**, **AC-8**
2. Move `chilled`, `breakChill`, `vsChilledPct`, Corpse Burst and spreading fire onto piles; make
   `grave_mark` a plain status; engine tests for every scenario above, satisfies **AC-10**, **AC-11**
3. Rewrite `src/content/elements.ts` and convert every unit, the Northmen trait and the `chill` item
   to the four elements; Stand Off applies 6 frost stacks; remove the old `dot` fields; a content test
   that only the four elements are applied, satisfies **AC-1**, **AC-9**
4. Tokens for every ailment number and the tooltip text of each converted unit, satisfies **AC-13**
5. Battle view: element tints, shiver and labels with the stack count; `spellLook` and `reaction`
   mapping, satisfies **AC-12**
6. Rebalance: run the unit review battles and `npm run stars` before (on the commit before step 1)
   and after, per affected group; tune each unit to its peers' spread and every step to the floor;
   record in `docs/PLAN.md`, satisfies **AC-14**

## Consequences

**Positive**:
- One rule per element, in config; a team built on one element now adds up.
- Bleed works on a target that stands still; the first pulse is predictable.
- Players see how much of an element sits on a unit.

**Negative / tradeoffs**:
- About 32 units, the Northmen trait and an item change power at once; the rebalance is the biggest
  part of the work, and run win rates move.
- Teams that stack one element can reach strong slows fast (a Northmen board will max frost quickly),
  which the rebalance has to watch.
- The per stack list costs a little more work per pulse than one value.

**Neutral**:
- Tests that assert on the old ids (`chill`, `winter`, `plague`, `hobbled`) and on per id stacking
  change with the content.
- Specs 0033, 0048, 0049 and 0052 describe chill, winter and plague in their old form; they stay as
  history and this spec supersedes those parts.

## Migration plan

**Strategy**: big bang behind one commit series on a branch (the engine has no live data; saved runs
store unit ids, not ailments).
**Phases**:
1. Engine and content conversion (build steps 1 to 5), gate green with the old numbers carried over
   as closely as the new rules allow.
2. Rebalance (step 6), one commit per affected group.
**Rollback**: revert the commit series; nothing persists ailment state.
**Risks**: a unit whose identity rested on a special rule (Corpse Burst, Hew, Fimbul's winter) loses
its punch; the scenarios in step 2 and the battle runs in step 6 guard against it.

## Follow-up

- [ ] After the rebalance, rerun `npm run sim -- --runs 500` and `npm run factions` (the Northmen trait changes the most) and record them.
- [ ] Decide whether bosses or later items should resist stacks (out of scope here).
