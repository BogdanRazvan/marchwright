# Review, main, 2026-12-25

**Reviewed by**: claude-sonnet-5-6 (author on Claude Opus 5.6)
**Scope**: 94 files in commits 7ca898d, 729bd59, 2caca02 and 58893ce, judged at HEAD 61b8e03 (the Unlit redraw in 729bd59 left out)
**Verdict**: Changes requested

## Summary
The change adds three bosses per act with rolled skills, health phases, a boss bar and banner, a prize after acts 1 and 2, and an item from every second plain battle won. The core work is careful: the roll is pure, the health hold sits in the one damage path, relics are kept out of every item source, saves are checked, and each skill has a test. One acceptance criterion is missed: the banner still moves when the game's own Reduce motion setting is on. The other findings are small.

`tests/bosses.test.ts` and `tests/spoils.test.ts` pass at HEAD (86 tests). The full suite and the balance tools were not run, so AC-16 to AC-18 were not checked. `src/tools/bosses.ts` has an uncommitted change in the working tree (a `--trial` flag) that is not part of this review.

## Major
### 🟠 The boss banner moves even with Reduce motion on, `src/ui/styles.css:3472`
**Problem** (confirmed): the slide and fade of `.boss-banner` is gated only by the media query `prefers-reduced-motion`. The game also has a Reduce motion setting (`src/ui/screens/Menu.tsx:319`), which puts the class `calm-motion` on the root (`src/ui/settings.ts:100`). No rule stops the banner under that class.
**Why it matters**: AC-10 says that with reduced motion on, a banner appears and goes without moving. A player who turns the setting on, with a system that does not ask for reduced motion, still sees each banner slide in.
**Suggested fix**: gate the animation the way the other ones in this file are gated, with `:root:not(.calm-motion)` inside the media query.

## Minor
### 🟡 Later blows of the same action are thrown away after a mark is reached, `src/core/battle/simulate.ts:5062`
**Problem** (confirmed with a probe): the phase only starts at the next `startPhases` call, which comes after the whole action. Until then the boss still sits at the mark with the phase not started, so every further blow of that action is cut to 0. With an attack that takes the boss to 66% and an item that adds 50 true damage on hit, the log reads `attack 340, hp 660` then `item 0, hp 660`, and the same again at 33%. The same holds for a second damage step of one cast and for two effects of one strike. Those empty blows still emit a damage event and fire `onDamaged` and `onAttackHit`.
**Why it matters**: AC-5 loses "the rest of the blow", not the blows that follow it. Damage from items and multi step skills is silently lost twice per boss fight.
**Suggested fix**: decide which is meant. Either treat the mark as reached once health is at it (so later blows land and can carry on to the next mark), or say in the spec that the whole action is cut.

### 🟡 Mirror Stance and Still Water pile up, `src/content/characters/empire/iron_shogun.ts:150`, `src/content/characters/empire/masterless_blade.ts:129`
**Problem** (confirmed): both add to what is left over. `addMirrors` sums the charges, and `block` sums unless `refill` is set (`src/core/battle/simulate.ts:3527`). A probe with a team that casts nothing shows the mirror count at 1, 2, 3, 4, 5, 6.
**Why it matters**: the text says the next enemy skill and the next 3 basic attacks. After a quiet stretch (few casters, or the Blade hidden by Smoke Step) the boss holds several mirrors or six and more blocks. The Masterless Edge relic already uses `refill` for this reason.
**Suggested fix**: give Still Water `refill: true`, and cap Mirror Stance at one mirror. Retune with `npm run bosses` if the rates shift.

## Nits
- ⚪ `src/ui/screens/SiegeScreen.tsx:193`, the prize title names the boss from `bossOf`, not the one that fought. A save from before spec 0153 can hold another boss, so the title would name one you did not fight while the relic card is from the one you did (`bossIn`). Traced in code.
- ⚪ `docs/specs/0153-boss-phases-and-rewards/index.md` (relic table), bafd4e7 changed the relic health values (Cinder Standard 100 to 20, Gravebinder's Ring 350 to 430, Duelist's Cord 250 to 290, Empress's Locket 300 to 340) and the table still shows the old ones. A relic worth 20 health also looks very thin, so it is worth a second look.
- ⚪ `tests/bosses.test.ts:151`, the four control effects are checked for half length on a boss, but the Dreamwalker wake stun named in AC-6 is not.

## Strengths
- One health hold in the damage path covers overtime, ailments, chains and reflections, and shields still absorb in full.
- `bossOf` is a pure function of seed and act, so map, fight, scouting and reload agree without saving a new field, and older saves still load.
- The save check refuses a boss with repeated or foreign skills, and `itemPool` is a single gate that keeps relics out of shops, chests, events and enemies. The smithy refuses them too.
- The siege and boss prizes now share one roll while the siege keeps its own dice streams.
- The tests use a quiet boss to show the engine alone, then one test per skill, plus drags on a full board.

## Test coverage
Good for the roll, the phases, control, all 45 skills, relics, the prize, saves and the battle item count. Not covered: the wake stun on a boss. The boss bar, the banner queue and the store toast wiring have no test, which fits a project with no component tests; a run of the app should check the banner with Reduce motion on and Skip.
