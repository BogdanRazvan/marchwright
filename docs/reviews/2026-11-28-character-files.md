# Review, raz-modex/main (2711445..HEAD), 2026-11-28

**Reviewed by**: Sonnet 5.5 review subagent (author on the same model family, separate session)
**Scope**: 47 hand-written files plus 219 generated character files (sampled), commit range 2711445..HEAD
**Verdict**: Approve with nits

## Summary

Moves every unit into one file under `src/content/characters/<faction>/<id>.ts`, renames the old evolution level to `stars`, and adds a new offer-tier `rarity` rolled from `config.economy.rarityOdds`. `tsc`, `eslint` and all 230 tests pass. I found no remaining place where the old meaning of `rarity` silently changes core behaviour: enemies.ts, roster.ts, simulate.ts, text.ts and the offers/draft paths use `stars`, `cost` or `evolvesInto` correctly. The remaining issues are cosmetic UI mixing of stars and rarity, a few weak or missing validations against AC-10, and a test that does not prove old saves load.

## Minor

### 🟡 Portrait mixes stars (class) and rarity (colour), `src/ui/components/info.tsx:88`

**Problem**: `UnitPortrait` uses `r${d.stars}` for its CSS class but `--rc` from `rarityColor(d.rarity)`. `.portrait.r1` (styles.css:741) removes the rarity ring, so every 1 star portrait loses its rarity cue, including rare and unique base characters. `.portrait.r4 .figure` (styles.css:748) glows in the rarity colour, so a 4 star common glows grey. Cards and chips (`unit-card r${rarity}`, `chipClass`) are rarity-driven, so the same unit reads differently by surface.
**Why it matters**: AC-9 wants stars and rarity shown with their new meanings. The library and tree chips are where players compare rarities, and rare 1 star units now show no rarity ring there.
**Suggested fix**: Pick one rule. Class by rarity for the ring and colour, and show stars with `StarTag`. Or keep the stars class but drop the `.r1` ring removal.

### 🟡 3D ring and sparkle still blend the two meanings, `src/render3d/BattleView3D.ts:1178` and `:2040`

**Problem**: The shimmer picks its colour with `rarityColors[u.look.stars - 1]`, which indexes the rarity palette by stars. A 3 star common sparkles in the "unique" purple, and the comment still says "Unique and legendary units shimmer". The floor ring is now `def.rarity >= 2 || look.stars >= 2`, and the comment still says "rarity ring (rare and up), or a pale one for an evolved common". A 4 star rare gets the same ring as a 1 star rare, and stars only show through the aura.
**Why it matters**: Cosmetic only, but it is the exact class of leftover the rename was meant to remove. The compiler cannot catch it because both are numbers.
**Suggested fix**: Decide what the ring and shimmer express (probably ring = rarity, shimmer and aura = stars) and use a dedicated star palette (or the gold used for stars) instead of indexing `rarityColors` by stars. Fix both comments.

### 🟡 AC-10 "existing save loads" is not tested against a pre-change save, `tests/offers.test.ts:63`

**Problem**: The test builds a run with today's code, rewrites unit ids to a hand-listed set, and serializes and loads it. It cannot fail if a pre-change save shape differed. The stated invariant (ids unchanged, no migration) is only checked by 5 ids existing.
**Why it matters**: Saves are the one persisted contract this change touches. A frozen fixture from 2711445 (or the id set diffed against `git show 2711445`) would actually prove it.
**Suggested fix**: Commit a small JSON save produced by the old build and load it in the test, and/or assert that the full old id list (from the deleted roster and evolutions) is a subset of the new ids.

### 🟡 Several AC-10 checks live only in tests, not in `buildContentIndex`, `src/core/content.ts:76-100`

**Problem**: The checks "every file has all six sections", turnSpeed present and positive, `range >= 1`, base rarity matches price, and a 4 star player character has no upgrade are test-only (`tests/characters.test.ts`). `buildContentIndex` checks `maxHp`, `attackSpeed` and `range` but not `turnSpeed` or `magicResist`. Missing sections are caught by TypeScript, so only values are at risk. A `turnSpeed` of 0 is treated as an instant turn (simulate.ts:515), so a typo silently makes a unit turn instantly instead of failing.
**Why it matters**: The spec says "content is data validated by buildContentIndex", and tools that build contexts from modified db copies skip the vitest file.
**Suggested fix**: Add `turnSpeed > 0` (and `magicResist >= 0`, `maxMana > 0`) to the `bad stats` check, and reject `stars === maxStars` with a non-empty `evolvesInto` explicitly (it is currently only caught indirectly as "star 5 target").

### 🟡 Ability identity check only covers cast abilities, `src/content/units.ts:37`

**Problem**: The registry compares by object identity for `abilities.cast` only. Evolved characters get their passive from their own file and are not checked, and an evolution that copies the base ability literally (same id, equal content, different object) is rejected as a "different definition", which is the intended strictness but gives an error message that does not say which two characters clash ("another character").
**Why it matters**: The error is hard to act on when the content grows. Passive ids could also collide silently.
**Suggested fix**: Record the first definer's id and name both characters in the message. Optionally run the same identity check for passive ids.

### 🟡 "A 3 star takes nine 1 star" test is tautological, `tests/characters.test.ts:76`

**Problem**: It asserts `config.units.maxStars === 4`, `mergeCount === 3` and `3 ** 2 === 9`. It does not exercise the merge logic in `roster.ts`.
**Why it matters**: AC-6 (three identical evolve, a 3 star takes nine) has no real behavioural coverage in this diff, though `tests/run.test.ts` may cover a single merge.
**Suggested fix**: Add a roster test that merges nine 1 star units into one 3 star unit via two rounds of evolution.

## Nits

- ⚪ `src/ui/components/info.tsx:32`, `rarityName` fallback still says `Level ${level}`, and it duplicates `rarityName` in `src/core/units.ts:12` (which says `Rarity N`). Reuse the core one.
- ⚪ `src/core/defs.ts:115`, comment "a random common of this cost" is stale. `randomUnit` still filters by price (`cost`) over all unlocked 1 star player units, so cost 2 now means "a rare-priced unit". Behaviour is fine and matches the old results, but say "of this cost".
- ⚪ `src/render3d/aura.ts:5`, header comment "soft ground glow for rares ... orbiting motes for uniques ... legendaries" now reads as rarity but the code switches on stars (2, 3, 4).
- ⚪ `docs/specs/0002-character-files.md:4`, Status is still "In Progress" while all five build-plan steps are checked.
- ⚪ `src/art/look3d.ts:166`, the look cache is keyed by id only, so a def with the same id but different stars (tests, tools) gets the first def's `stars`. Harmless with the static content; key by `id` and `stars` or do not cache `stars`.
- ⚪ `tests/characters.test.ts:60`, the rarity-from-price check is test-only by design (a rare may later cost something else); fine, but a comment in the spec's follow-up would say when to drop it.

## Strengths

- Offers edge cases are handled well: `rollRarity` filters out zero weights and empty pools so `rng.weighted` cannot throw, `rarityOdds` clamps for floors beyond the table, and `buildContentIndex` rejects any floor with no weight on a rarity that has an offerable character.
- Evolution rarity is enforced in validation (`must keep its rarity`) and exactly one star higher, so enemy upgrades and roster merging (which use `evolvesInto` and `cost`) stay correct with stars.
- The old `rarity` level uses were converted thoroughly: battle `level: def.stars`, per-level ability text (`describe` level), aura, model rim light, `unitSpawned.stars`, tools. No leftover `u.rarity === 1` or `rarity >= n` comparisons that mean evolution level remain in `src` (I grepped them all).
- look3d falls back sensibly for units outside content (same faction and role, then first character) and only caches known characters.
- Ability sharing by identity (evolutions import the base file's object) is simple, and the registry throws a `ContentError` on a clash.
- Generated samples (mage_apprentice, arcane_apprentice, ashen_marshal, sentry_turret) are consistent: base ability imported, boss legendary at 4 stars with turnSpeed 184.8, turret pool `summon`, upgrade `[]`.
- Balance impact (bot win rate about 33% to 27%) is measured and written into PLAN.md rather than hidden.

## Test coverage

Good for the new logic: `tests/characters.test.ts` (index lists every file, six sections, upgrades one star higher with same faction, role and rarity, ability identity along upgrade lines, odds shape and monotonic growth, rejection of bad stars, rarity and odds) and `tests/offers.test.ts` (only 1 star player units, floor 1 has only common and rare, higher rarities grow later, the draft rolls common and rare). Gaps: no behavioural merge test for the nine-to-a-3-star rule, no fixture from a real old save, no test for the `randomUnit` event cost path or for a floor whose odds point only at an empty rarity (the validation branch in `content.ts:173` is untested), and no test that UI code picks stars versus rarity (not unit-testable here). Battle fingerprints were verified by the author before the odds change but are not part of this diff, so I could not recheck AC-8.

## Resolution (2026-11-28, same day)

- Portrait: class and colour both follow rarity now (`portrait r${rarity}`); stars show as ★ tags.
- 3D: the floor ring shows rarity only (rare and up, and bosses); 3 and 4 star shimmer uses the stars'
  gold, not the rarity palette. Comments updated.
- Saves: `tests/fixtures/save-before-character-files.json` was written by the build before this change
  and loads (with its 2 star units) and plays on; `unit-ids-before-character-files.json` (all 219 old
  ids) are all still present.
- Validation: `buildContentIndex` now rejects `turnSpeed <= 0`, negative armor, magic resist, mana or
  move speed, and a 4 star unit that evolves. Tested.
- Ability clash message names the character that defines the copy and the one whose ability to cast.
  Passives are not identity checked: their ids are path names shared on purpose (every Bastion has
  `bastion`).
- Stars: a real test in `tests/run.test.ts` merges nine 1 star units into one 3 star unit, three at a
  time; the constants-only test now checks that only 4 star characters stop evolving.
- Nits: `rarityName` reuses the core one; the `randomUnit` and aura comments are fixed; the look cache
  keys on id, stars and pool; the spec notes when the rarity-from-price test can go; spec accepted.
- Battle fingerprints: identical to the baseline once the renamed spawn event field (`rarity` to
  `stars`) is mapped back.
