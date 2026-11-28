# Review, raz-modex/main (commit eb473fa, range 2a99506..HEAD), 2026-11-28

**Reviewed by**: Claude Sonnet 5.5 (author on Claude Sonnet 5.5)
**Scope**: 66 files (12 new characters, 28 removed, engine and tests), commit range 2a99506..HEAD
**Verdict**: Changes requested

Line numbers refer to the committed `src/core/battle/simulate.ts` (`git show HEAD:...`), not the working tree.

## Summary

The commit replaces the templar roster with four 3-star lines and adds a set of general mechanics (cross and capped areas, `row`, `split`, shield `onBreak`, `block`, `fromMelee`, `stunIfBlocked`, `hot`, stacking dots, `damageTakenFromOthers`, `targeting`). The engine changes are small, deterministic (no `Math.random`, RNG drawn only when there is a real choice) and mostly correct. The character files match their comments and abilities. The headline problems are: `rangedFirst` can leave a unit shuffling forever without attacking, two templar auras share one buff id so the armor value is order dependent, and the "needs an upgrade" validation was deleted rather than narrowed. Several new branches have no test.

## Major

### 🟠 `rangedFirst` fallback walk never attacks: the unit can shuffle forever, `simulate.ts:526-529`

**Problem**: With `targeting: 'rangedFirst'` the target is always the nearest ranged enemy, even when it is out of reach. If the path to it is blocked, `moveToward(u, target, 1, range)` returns false and the code falls back to `moveToward(u)`, which steps toward "any enemy in range". But `u.target` stays the unreachable prey. It is never `inRange`, so `attack` is never reached. `pathStep` never treats the start cell as a goal, so a Scout standing next to an enemy keeps stepping to another neighbouring cell each tick instead of striking.
**Why it matters**: Whenever the ranged enemy is walled in or unreachable (full line of enemy melee, edge of board, only reachable through occupied cells), the Scout (and any later `rangedFirst` unit) stops fighting until the wall opens. This can stall a fight to overtime and distorts balance results.
**Suggested fix**: When the prey cannot be reached (the chase move returned false), re-pick as `nearest` for that tick (target an enemy in reach, else the nearest) so the unit attacks what blocks it. Add a test with the ranged enemy behind a full row.

### 🟠 Squire and Marshal share the buff id `shield_wall` with `stacking: 'refresh'`, `squire.ts` / `marshal.ts` (passive), `simulate.ts:1159`

**Problem**: `applyBuff` with `refresh` only extends `until` and keeps the stats of whichever instance was created first. Both characters apply `id: 'shield_wall'` (15 vs 25 armor). An ally beside both gets whichever value arrived first, for the whole fight, because the buff never expires while either source refreshes it. Two Squires also never add up. The passive ids are the same too (`shield_wall`).
**Why it matters**: The Marshal's 25 armor is silently replaced by the Squire's 15 depending on spawn order, so the star upgrade can weaken a neighbour's armor. The tooltips promise values that are not delivered.
**Suggested fix**: Give each aura its own buff id (and passive id), or decide on and test the intended combination. Add a test with a Squire and a Marshal beside one ally.

### 🟠 Validation guarantee removed instead of narrowed, `src/core/content.ts:82`, `tests/characters.test.ts`

**Problem**: The rule "a N star player unit needs an upgrade" is deleted outright. The only remaining guard is test code, and the generic test in `characters.test.ts` was relaxed to "every 1 star character evolves". A 2 or 3 star non-templar unit (or a templar line that ends at 2 stars) with `upgrade: []` now passes `buildContentIndex`. `content.test.ts` still catches it for the current data only because it hard-codes `templar ? 3 : 4`.
**Why it matters**: The runtime validator is the contract for content authors; the templar exception is encoded in a test instead of the validator, and a dead-end line is now undetected in any other faction.
**Suggested fix**: Keep a validator rule: a unit below max stars with no upgrade must be the top of a line that is explicitly allowed (e.g. a per-faction or per-unit `maxStars` or a `lineEnd` flag, or check that every 1 star unit reaches at least 3 stars). Restore the strict per-faction assertion in `characters.test.ts`.

## Minor

### 🟡 Dot stack cap math uses the current application only, `simulate.ts:1032`

**Problem**: `min(existing.perPulse + perHit, perHit * maxStacks)`. The existing dot keeps its first `source`, and the id `burn` is shared with other characters, so a Priest's stacking burn adds on top of (or is capped below) another unit's non-stacking burn on the same target (cap 70 can lower a stronger burn). With `stacks: true` and no `maxStacks`, `perHit * Infinity` is NaN if `perHit` is ever 0.
**Suggested fix**: Use a distinct id for stacking dots (e.g. `searing_faith`) or document the merge; guard the zero case; consider crediting the latest source.

### 🟡 `onAttack` items fire on a healer's heal swing, `simulate.ts:679` and the heal branch of `resolvePending`

**Problem**: `attack()` still fires `onAttack` with the ally as `eventTarget`, and the extra-attack proc (Twinstrike) queues an extra pending hit that is turned into a (weaker, `attackTempo` not skipped) heal. `onAttackHit` effects (lifesteal, Spellblade, Steady Aim style buffs) never fire for a healer. That is probably intended, but any future item that does damage on `onAttack` to `eventTarget` would hurt allies.
**Suggested fix**: Skip `onAttack` when the target is an ally, or state the rule in the `targeting` doc comment; test one item on the Cardinal.

### 🟡 Healer stays on a full-health ally, `simulate.ts:501-510`, `pickAlly`

**Problem**: Like enemies, a healer keeps its target while it is alive and in reach. It does not prefer hurt allies, so the Cardinal can spend swings healing a full-health frontliner while another ally is dying (the `heal` call then does nothing and emits nothing). Melee-first does not help because melee allies are often at full health.
**Suggested fix**: Re-pick among hurt allies (or bias to the lowest HP% in reach), or accept and document it. Balance numbers for the Cardinal depend on this.

### 🟡 `block` is invisible and reported as a dodge, `simulate.ts:1250-1264`

**Problem**: A blocked attack returns `dodged: true` (correctly skipping `onAttackHit`) and emits a `damage` event with `amount: 0, absorbed: dmg`, which looks like a shield absorbing. There is no status event for the remaining block count, so the UI cannot show it, and `absorbed` in event totals now counts blocked damage. Block is consumed after armor and `damageTakenFromOthers`, which is fine, but a hit ignored by dodge first never consumes a block (intended, worth a test).
**Suggested fix**: Emit a status (e.g. `block` with charges) or a dedicated event; keep `absorbed` for shields only.

### 🟡 Rogue targeting after the target dies: `damageTakenFromOthers` uses a stale or null target, `simulate.ts:1243`

**Problem**: `src !== target.target` is true when the Knight Brother has no target yet (battle start, stunned unit with a dead target), so he takes 40% from everyone, including the unit about to become his target. Harmless mostly, but the first blows and any damage while he is stunned are reduced.
**Suggested fix**: Treat "no target" as normal damage, or document it.

### 🟡 New effect steps are not validated, `src/core/content.ts` (`checkSteps`)

**Problem**: `checkSteps` does not recurse into `shield.onBreak` (a `summon` of a non-summon unit there goes unnoticed), and `row.max`, `area.max`, `maxStacks` and `stunIfBlocked` are not range checked.
**Suggested fix**: Recurse into `onBreak` and reject non-positive `max` values.

### 🟡 Test gaps for new branches

Not covered: `area.max` ordering and ties (Crusader), `row` with `maxDistance` and with no allies, `split` with 1 target, shield `onBreak` not firing on expiry or when the caster is dead, `fromMelee` not consuming `oncePerBattle` on a ranged hit, knockback that succeeds not stunning, `hot` and `dot` sharing an id, healer ignoring taunt and preferring melee allies, healer walking into reach, the `rangedFirst` fallback, and `farthestInReach` ties (RNG draw). The "shield bursts" test only checks that at least two ability damage events exist.

## Nits

- ⚪ `src/content/traits.ts`: templar tier 2 and tier 4 now give identical stats (74 armor, 47 magic resist), so the 4-unit tier does nothing; was 56/57 before, so probably intended to keep.
- ⚪ `simulate.ts:586`: `reach` is built before the `rangedFirst` branch and unused when it returns; compute it lazily.
- ⚪ `squire.ts` / `scout.ts`: dummy cast `squire_none` / `scout_none` with `gainMana 0` exist only to satisfy the type; a short comment would help.
- ⚪ `src/ui/format.ts`: `damageTakenFromOthers` is a multiplier (0.4) shown as a raw number under "Damage taken from others"; format as a percent.
- ⚪ Squire and Marshal refresh their aura buff every 0.5s, emitting a `statusApplied` event per neighbour per pulse (event volume); a longer pulse or no event on refresh would shrink replays.

## Strengths

- No `Math.random`; every new RNG draw (`pickAlly`, `farthestInReach` ties) happens only when there is a real choice and goes through the seeded battle RNG over uid-ordered units.
- `hot` and `dot` are kept apart cleanly (`d.heal` in both lookups), and `onMove`/stat code ignores heals.
- Shield `onBreak` runs only on damage (not expiry), checks the caster is alive, respects `MAX_DEPTH`, and runs after HP and `onDamaged` handling.
- `fromMelee` is applied before `oncePerBattle` is consumed, so a ranged hit does not waste the Foot Archer's reaction.
- `stunIfBlocked` correctly covers off-board, occupied and immobile targets and skips dead targets; `split` guards single and zero target steps.
- The healer path never picks itself or enemies, bypasses taunts, and the heal path in `resolvePending` skips `onAttackHit` as intended.
- Old save handling is explicit (the removed id list is asserted both ways in `offers.test.ts`), and the character files follow the repo's one-file-each convention with stand-ins documented.

## Test coverage

`tests/templarMechanics.test.ts` and `tests/templars.test.ts` cover each mechanic and each character's headline behavior on the happy path, using minimal units. Existing tests were migrated to the new ids; the star, evolution and spell-look assertions were relaxed (characters.test.ts, content.test.ts, spellLook.test.ts) to accommodate 3-star lines, which loosens the generic guarantees (see the validation finding). The edge cases listed under Minor are untested.

## Resolution (2026-11-28, same day)

- **rangedFirst fallback:** when the prey can't be reached, the unit takes on whoever is in the way (default
  pick, kept until it dies or leaves). Test: a hunter facing a full wall of posts attacks the wall.
- **Aura ids:** Squire `squire_ward`, Marshal `marshal_ward` (passives `shield_wall`, `iron_wall`): they stack;
  pulses every 1s for 1.5s (half the events). Tested on the real characters.
- **Validation:** restored as "below max stars needs an upgrade, unless `lineEnds`" in `buildContentIndex`;
  the four templar tops set `lineEnds: true`; strict test restored, plus dead-end and marked cases.
- **Dot stacking:** never lowers a stronger dot of the same id from elsewhere; no `Infinity` math (no NaN).
  The Priest keeps the `burn` id so burn visuals still show.
- **Healer:** no `onAttack` procs on a heal swing; prefers hurt allies and leaves a full-health one when
  another in reach is hurt. Tested (with a taunt in play).
- **Block:** its own event flag (`blocked: true`, no absorb) and a `block` status; the view shows "blocked"
  and a guard reaction.
- **damageTakenFromOthers:** only while the unit has a target.
- **Validation of new fields:** `checkSteps` recurses into `shield.onBreak` and range-checks `max`,
  `maxStacks`, `block.attacks` and `stunIfBlocked`.
- **Tests added:** capped area order, row with nobody hurt in reach, split with one target, no burst on
  expiry, ranged hit not consuming a melee-only once, landed knockback not stunning, healer taunt and
  preference, hunter fallback, farthest ties by seed, block status.
- **Nits:** `reach` computed lazily; placeholder casts commented; "Damage from others" shown as a percent.
  The identical tier stats (74/47) are kept on purpose: the 4-unit tier pays through more members, and both
  tiers measure inside the budget band.
