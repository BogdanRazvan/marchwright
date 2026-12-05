# Review, raz-modex/dao-line (commits d05a63d, a05c4fc, 3c2bdd5), 2026-12-05

**Reviewed by**: reviewer subagent, Sonnet 5.5 (author on the same family; fresh context)
**Scope**: 62 files, range 308915e..3c2bdd5 (spec 0059 steps 4 to 6)
**Verdict**: Changes requested

## Summary
Adds bounty, siege, caravan and watchtower places, four warband minigames and seven panel minigames, with a
saved `siege` and `minigame` phase, save version 13 and good test coverage. The core is deterministic and
pure (no banned calls found), rewards are capped, and double dispatch is blocked by stage checks. Two real
exploits or data-loss paths remain (stale scouted quest offers, reload retries of skill games), plus a few
minors. Of the four runtime-verify observations: the key warning is confirmed, the brawl power display is
confirmed, the puzzle buy-slot is confirmed (minor), and the bot brawl rate is a tuning matter, not a defect.

## Major
### 🟠 A scouted quest offer can send a second unit away and destroy the first, `src/core/run/run.ts:645` (with `src/core/run/places.ts:431`)
**Problem**: A watchtower rolls quest offers up to 4 floors ahead while `s.away` is null (`rollQuests`
returns `[]` only when a unit is away at roll time). On arrival, `seen.rolled` is used as is. Nothing
re-checks `s.away`: `choiceBlocked` has no away rule and `sendAway` overwrites `s.away` after removing the
second unit from `s.units`.
**Why it matters**: Take a quest at place A, with a tower seen earlier that scouted quest place B (before
the first unit returns). Taking B's quest overwrites `away`, and the first unit is gone for good. Data loss.
**Suggested fix**: On arrival, drop a scouted quests roll when `s.away` is set (roll fresh, which gives the
empty list), and also make `sendAway` or `choiceBlocked` fail when `s.away` is already set. Add a test.

### 🟠 Reloading mid play gives free retries of skill games; memory becomes a guaranteed free unit, `src/ui/minigames/Memory.tsx:22` (also `Catapult.tsx`, `Archery.tsx`, `Arrows.tsx`, `Bridge.tsx`)
**Problem**: In stage `playing` the saved phase keeps the full layout, but progress lives only in component
state. A reload (or the 500 to 900 ms delay before `finish`) restarts the same game with the same layout.
docs/PLAN.md records this as a choice ("starts over with the same layout"), but it is exploitable.
**Why it matters**: Memory: flip cards, reload, replay with every position known, so 6 of 6 pairs and the
prize unit join every time. Catapult: shoot, see short or long, reload, fire the known-good values for the
18 gold and a component. Archery and bridge allow unlimited attempts. Spec AC-5.1 says each game "can be
lost".
**Suggested fix**: Count a reload as an attempt. For example, on `play` store a started marker and, when a
panel mounts with progress already used (or the phase loads in `playing` for a skill game), treat it as a
forfeit: pay the minimum via `minigameFinish` with the worst score. Or persist per-move progress in
`MinigameState` as bones and shell already do.

## Minor
### 🟡 React unique key warning in the puzzle row, `src/ui/screens/MinigameScreen.tsx:291`
`units.map((u) => mine(u))` returns a `<figure>` with no key (confirmed). Wrap with `<Fragment key={u.uid}>`
or give `mine` a key.

### 🟡 Brawl panel shows power that ignores bonuses, `src/ui/screens/MinigameScreen.tsx:358`
`unitPower` is `unitValue + 2 per item` only (`src/core/run/power.ts:9`): the champion's floor scaling and
your unit's `bonus` do not count (confirmed). It misleads the choice to fight. It also feeds
`strongest()` for who brawls and who plays the puzzle. Either show the scaled value or label it "base power".

### 🟡 Puzzle prepare still allows buying a board slot, `src/core/run/run.ts:215`
Recruit actions were guarded by `ph.only`, `buySlot` was not (confirmed). Gold spent there does not help the
puzzle (only the chosen units fight). Add the same `ph.only` guard.

### 🟡 Wager timeout favours the far band, `src/core/minigames/wager.ts:50`
`result.winner` is `enemy` at the hard cap (and on a simultaneous wipe, which is handled). A stalled fight
with both sides alive therefore pays side 1 and loses side 0. Treat "both sides have survivors" as a refund
like the wipe.

### 🟡 A living unit with under 0.5% health counts as fallen, `src/core/battle/simulate.ts:628`
`hpEnd` rounds to 0 for a survivor; `siegeAfter` then marks it fallen (`hpEnd <= 0`) and `soloSetup` of a
gauntlet runner reads 0 as a fresh `hpPct 0`. Use `Math.max(1, ...)` for living units.

### 🟡 `SOLO_FIGHTS` is dead for its minigame entries, `src/core/run/run.ts:716`
`finishBattle` returns through `settleMinigame` before the caravan check, so `brawl`, `gauntlet`, `wager`
and `puzzle` never reach it. Only `duel` matters. Drop the dead entries or move the check above the early
return and add a test that a lost minigame fight keeps the cart.

### 🟡 Skill scores are trusted from the client, `src/core/minigames/panel.ts:197`
`minigameFinish` clamps the range, so the cap of 18 gold holds, but a call straight after `play` pays the
best score (and the memory unit, the catapult component, the bridge item). Acceptable for a single player
game, but record it as a known limit, or pair it with a minimum elapsed ticks or the attempt marker above.

### 🟡 Memory prize is unreachable if the roll holds fewer than 6 distinct picks, `src/core/minigames/panel.ts:61`
`rollUnitOffer` may return fewer than `pairs` units; `score >= pairs` can then never hold and the intro
still promises a unit for all 6 pairs. Pad or reroll to `pairs`, or compare to `units.length`.

### 🟡 Save validation of a minigame phase is shallow, `src/core/run/save.ts:122`
Only `memory.cards` is checked. A hand edited or truncated save (for example `archery` with no `shots`,
`shell` with no `rounds`) passes `checkRun` and then crashes the panel on `.map`. Check the per-game array
fields, as done for memory.

### 🟡 Bones and shell repeat keys can burn the pot, `src/ui/minigames/Bones.tsx:70`
`useKeys` drops repeats only for Space; holding `R` fires one roll per repeat. A held key rolls into a skull.
Ignore all `e.repeat` events for roll keys.

## Nits
- ⚪ `src/ui/minigames/Memory.tsx:60`, `role="grid"` on a div of plain buttons without rows or cells is invalid ARIA; use a list or drop the role.
- ⚪ `docs/PLAN.md`, the "before" sim baselines differ between steps (30.2, 29.8, 31.6) because of the other session's uncommitted unit changes; note which tree each ran on.
- ⚪ `src/ui/minigames/*.tsx`, the `window.setTimeout` calls before `finish` are never cleared; harmless today (stage gating makes a late finish a no-op) but a `useEffect` cleanup would be tidier.
- ⚪ `src/core/minigames/common.ts:86`, `export type { RunState }` re-export has no importer in the range.

## Checked and found fine
- Determinism: no `Math.random`, `Date`, `Math.pow/exp/sin` in the new core files; all randomness through named streams (`minigames`, `enemies`, `rewards`, `places`); seeds via `hashSeed`. Save version bumped to 13 and old saves dropped cleanly.
- Save and load of the siege, minigame and playing stages: the phases hold everything (waves, rolls, health, banked); `siege` and `minigame` are added to `PHASES` and validated; tests save and load each.
- Double dispatch: `play` (stage `intro`), `finish` (stage `playing`), `next`, `stop` and `siegeChoose` all change the phase or stage on the first call, so a second call fails with a `RuleError`. `leave` is refused in `playing` and `between`.
- Reward caps: every table is clamped by `maxGold`, the wager winnings are capped, bones and shell clamp again at settle, and a test checks each table.
- Bounty and caravan promise logic: `promisesPassed` runs before the place opens and excludes the target itself; the bounty is paid only on a won fight with no context, forfeit once on loss or pass; a delivered cart clears `s.caravan` and a rerolled shop keeps the free item. Watchtower entries are dropped by floor in `takeScouted`; scouted enemies reuse the same terrain by seed.
- Siege: health by uid, fallen sit out, loss pays banked minus last wave, never below 1 health (`chosen`). Warband actions are blocked in `siege` and `minigame` phases (`MANAGE_PHASES`).
- React: hook order is safe (all hooks before the early return in `MinigameScreen`); `useLoop` and `useKeys` use ref plus layout-effect for the latest closure and clean up the rAF and listeners; `sent` refs make the one-shot finish effects safe under StrictMode.
- Bot brawl rate (about 1 of 70 visits): a tuning outcome (the champion is one star above the cap and the bot only plays when it outpowers it), not a defect; the sim table notes it.

## Strengths
- Clear separation: one rules file per game, tunables in `src/content/minigames.ts` with a table-cap test, rolls frozen into the phase so replay tests are exact.
- Thorough tests (routes 410 lines, minigames 470 lines) with save/load, caps, replay and 11-visit rotation checks; PLAN.md records sim before and after for each step.

## Test coverage
Good: each place and game has a behaviour test, plus save and load, caps, replay determinism and the bot.
Gaps: scouted quest offer with a unit away (Major above), reload mid-play of a skill game, `hpEnd` near 0 for a living unit, wager timeout, a lost minigame fight keeping the cart, truncated minigame saves, and puzzle `buySlot`.
