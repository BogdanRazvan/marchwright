# 0115. The Coven, a witch faction that hexes

**Date**: 2026-12-12
**Status**: Accepted

## Summary

An eighth faction: the Coven, five witch lines (15 units) and one familiar summon. Every spell a witch casts
puts hex stacks on the enemies it targets. A hexed enemy heals less and takes more damage, and with enough
witches the hex bursts. The trait works only at odd counts (exactly 1, 3 or 5 witches), a shape no other
faction uses. The hex is a fifth stacking ailment (next to fire, frost, poison and bleed), so most of the
engine already exists.

## Context

Seven factions use five trait shapes: the ladder (Templars, Elves), the pact (the Eastern Dynasty at
exactly 3 and 6), the deep tiers (the Barrow at 3 and 7, the Dwarves at 3 and 5, the Sultanate at 4) and
parity (the Northmen at 2, 4, 6). Their main bonuses are armor, chill, the prey mark, a cannon, rising dead
and the sandstorm's misses. Nothing in the game punishes healing, and no faction is built around its spells.

The engine has no stat for "heals less" or "takes more damage" (`src/core/stats.ts`). `onAbilityHit` fires
only when an ability's damage lands (`dealt > 0`, `src/core/battle/simulate.ts`), so a root, a pounce or an
absorbed hit never fires it. Stacking ailments (spec 0055, `ailments` in `src/content/config.ts`) already
have a shared pile per element with a cap, a duration, per stack stats, expiry and drawn piles.

Traits count distinct unit ids per team (`teamTraits`), skip summons, and are worked out for both sides, so
enemy bands, the pit and bosses can field a faction too. An eighth faction spreads the shop thinner again:
when the Sultanate came in, the bot's win rate fell from 26.8% to 16.8% and the act budgets were cut 9%
(spec 0114). It stands at 25.2% after the latest balance pass.

## Requirements

**User stories**:
- As a player, I want a faction that wins by cursing the enemy, so that fights against healers and big tanks
  play differently.
- As a player, I want one witch to be worth putting in any team, so that the Coven can be a splash and not
  only a full commitment.

**Acceptance criteria**:
- **AC-1** (changed by the user on 2026-12-26): The Coven trait applies from 1, 3 and 5 distinct Coven unit ids on a
  team (summons don't count); 2 witches keep the bonus of 1, and 4 the bonus of 3. It was "exactly 1, 3 or 5" before, and
  where this spec still says "exactly", read "from".
- **AC-2**: When a Coven unit casts an ability, every enemy the ability targets gains 2 hex stacks, once per
  enemy per cast, whether or not damage lands (a root, a pounce or an absorbed hit still hexes). A double cast
  counts as a second cast. Basic attacks, items and other factions' abilities add none.
- **AC-3**: Each hex stack makes the enemy heal a set percent less (healing, lifesteal and shields, Noon's
  overflow shield included; revives are not cut) and take a set percent more damage from every source, after
  armor. The cut is additive and the heal multiplier never goes under 0. Stacks cap at 6 and share one timer,
  refreshed by each new stack; all stacks drop together when it runs out.
- **AC-4**: At exactly 3 and exactly 5, an enemy reaching 6 stacks bursts after the hit that capped it
  resolves: its stacks clear first, then it takes magic damage equal to a percent of its max health (resists
  apply). A boss takes half.
- **AC-5**: At exactly 5, a burst also puts 2 stacks on every enemy within 1 cell of it (the burst target,
  the dead, the untouchable and units underground are skipped; order by unit id). A burst caused by spread
  stacks does not spread again.
- **AC-6**: A hexed enemy shows a rune ring under its feet with one mark per stack, and a burst flashes violet.
- **AC-7**: The five lines below work as written in a battle, each star keeping its earlier twists
  (`tests/coven.test.ts`).
- **AC-8**: Each unit has its own figure and sprite with a Coven mark and none of another faction's; the
  familiar is a sculpted creature (`tests/figures.test.ts`, `tests/factionLooks.test.ts`, `tests/sprites.test.ts`).
- **AC-9**: All five lines are in the run pool and evolve to 3 stars (`tests/content.test.ts`).
- **AC-10**: Every tier is inside its band in `npm run factions` (exactly 3 and 5 on the exact band, 4 to 7%
  per slot; exactly 1 on the solo band, 8 to 14%). Judged once all five lines exist.
- **AC-11**: No Coven unit beyond ±0.25 of its cost peers (`npm run power`), every star step over +100%,
  no rarity break (`npm run stars`), and the bot's win rate over both acts stays 25 to 40% (act budgets
  retuned in `src/content/acts/` if needed). Judged once all five lines exist.
- **AC-12**: Every number in a tooltip comes from a `{...}` token; none is typed by hand.
- **AC-13**: The trait panel, the recruit card pips and the library show the Coven's tiers as 1, 3 and 5,
  with no pips past 5; an enemy team's Coven tier shows on the fight card, so the player sees the hex coming.
- **AC-14**: Both sides can be Coven. A hex uses the tier of the hexer's own team.

## Options considered

### Option 1: The hex as a fifth ailment, with the tier adding burst and spread

`hex` joins fire, frost, poison and bleed in `AilmentElement` and `ailments` config: cap 6, a shared timer,
and per stack values for two new stats. The Coven trait tiers carry a small `hex` block (burst and spread
settings). A new cast level hook adds the stacks.

**Pros**: reuses piles, expiry, stacking events and pile drawing; one place for cap and timer; the trait
holds only what tiers change.
**Cons**: ailments today carry per stack `attackSpeed` and `moveSpeed`, so the shape widens; the burst and
spread still need their own code.

### Option 2: A separate hex state on each unit

The trait owns everything: `hexStacks`, a timer and a spread flag on the battle unit.

**Pros**: fully separate from ailments, nothing else changes shape.
**Cons**: duplicates stacking, expiry, events and drawing that ailments already have.

### Option 3: Plain buffs with `stacking: 'stack'` and a new stack count trigger

**Pros**: reuses buffs; the trigger could serve other units later.
**Cons**: burst, clear and the no chain rule spread across a buff, a trigger and an effect; easy to loop;
the count shows only as buff copies.

## Decision

**Chosen option**: Option 1, the hex as a fifth ailment, with Coven tiers adding the burst and the spread.

**Implementation skills**: `faction-builder` (`.agents/skills/faction-builder/`) · `character-builder`
(`.agents/skills/character-builder/`)

## Rationale

Ailments already solve the hard part of stacks: one pile per element, a cap, a timer, events when they
change and a pile drawn on the field. Building the hex on them means the new code is only what is truly new:
two stats, the cast hook, the burst and the spread. A separate state (Option 2) would copy all of that, and
buffs (Option 3) would scatter the burst's rules across three systems where a chain bug hides in long fights.

The per stack values stay the same at every tier, so they live in the ailment config; what the tier changes
(burst at 3, spread at 5) lives on the trait, the way the Barrow carries `rise` and the Dwarves `cannon`.
The two new stats are useful on their own for items and later units.

## Feature design

**Data model sketch** (content data and battle state; nothing is saved between runs):

| Thing | Where | Fields |
|---|---|---|
| `hex` ailment | `AilmentElement` + `ailments.hex` in `config.ts` | `cap` 6, `durationSec` 12, `damageType` none (no ticks), `perStack` { `healingTakenPct` -8, `damageTakenPct` 4 } |
| New stats | `Stats` + defaults in `config.ts`; `statSnapshot`, stat names in the UI | `healingTakenMult` (1 = normal, floor 0), `damageTakenMult` (1 = normal) |
| Coven trait | `traits.ts`, id `coven`, `kind: 'faction'` | three tiers, `match: 'exactly'`, counts 1, 3, 5 |
| `hex` block on a tier | `TraitThreshold` (new optional field), validated in `content.ts` | `stacksPerCast` 2; `burst?` { `maxHpPct`, `bossMult` 0.5 }; `spread?` { `stacks` 2, `radius` 1 } |
| Pile source | the hex pile (battle) | `lastHexer` (unit uid, for credit), `fromSpread` (the capping stack came from a spread) |
| Units | `src/content/characters/coven/*.ts` × 15 | `faction: 'coven'`, class per line |
| Familiar | `black_cat`, `pool: 'summon'`, `faction: 'coven'` | sculpted in the forge (`SCULPT_PILOT`) |

Starting numbers (tuned with `npm run factions`, recorded in `docs/PLAN.md`):

| Tier | Stacks per cast | Burst | Spread |
|---|---|---|---|
| exactly 1 | 2 | none | none |
| exactly 3 | 2 | 10% of its max health | none |
| exactly 5 | 2 | 12% of its max health | 2 stacks, 1 cell |

Per stack at every tier: heals 8% less, takes 4% more (6 stacks: heals 48% less, takes 24% more).

**State transitions** (one enemy's hex pile): clean → hexed (1 to 5 stacks, timer refreshed by each stack)
→ at 6: burst (tiers 3 and 5: stacks to 0, then damage) or held at 6 (tier 1) → clean when the timer runs
out or the unit dies.

**Engine surface** (functions and hooks, not endpoints):

| Piece | Where | Behaviour |
|---|---|---|
| Cast hook | where an ability resolves its targets (cast level, not `onAbilityHit`) | if the caster's faction is `coven` and its team's Coven tier is active, each enemy target gets `stacksPerCast` once per cast |
| Heal cut | `heal()` and the `shield` effect, the Noon overflow shield | amount × `healingTakenMult`; lifesteal passes through `heal()` so it is cut too; `revive` is not |
| Damage boost | `damage()`, after armor, resist and flat reduction, every source and true damage, ailment ticks too | amount × `damageTakenMult` |
| Burst | after the hit that capped the pile resolves (queued, not inside the damage call) | clear stacks, deal `maxHpPct` × max health as magic (× `bossMult` on a boss), credit `lastHexer`; event `hexBurst` |
| Spread | after a burst at tier 5, unless `fromSpread` | 2 stacks on enemies within 1 cell (Chebyshev), skipping the target, dead, untouchable, underground; unit id order |
| Events | battle events | `hexBurst`; stack changes reuse the ailment pile events |
| Render | `src/render3d`, through the ink patch | ring with N marks from the pile count; violet flash on `hexBurst` |

**New pieces the roster needs** (in the build plan): a targeting mode `mostHexed` (enemy in range with the
most hex stacks, ties by unit id); an amount source scaled by the target's hex stacks; an `onHexBurst`
trigger (fires on the hexer, and on every Coven ally for Coven Mother); a damage cut on attackers scaled by
their hex stacks (Old Bones).

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Which tier applies | count of distinct Coven unit ids on that team, summons skipped | `teamTraits`, `match: 'exactly'` |
| Whose tier a hex uses | the hexer's team | AC-14 |
| Which casts hex | caster `faction === 'coven'` (the cat is a Coven summon) | unit def |
| Stacks, cap, timer, per stack values | `ailments.hex` and the tier's `hex` block | `config.ts`, `traits.ts` |
| Burst damage | target max health × `maxHpPct` × (`bossMult` on a boss) | stats at the burst; `bossIds` |
| Burst credit (meter, kills) | `lastHexer`; a dead hexer still gets credit; a spread burst credits the original burster | pile source |
| Spread targets | enemies within `radius` cells | battle grid |
| Doom Brew at exactly 1 | the exactly 3 tier's burst numbers | Cauldron Crone def |
| Unit stats and skill numbers | written at build time by copying cost peers, marked Assumed | character-builder skill |
| Tooltip numbers | `{...}` tokens on the data | trait, ailment and unit data |

**Key invariants**:
- Even Coven counts give no hex: Coven casts add no stacks.
- A pile bursts at most once per cap; stacks are 0 before the burst damage lands, so the burst never boosts itself.
- Stacks from a spread never start another spread.
- Deterministic: no `Math.random`; every pick breaks ties by unit id.

**Security model**: none; a single player game with no accounts or saved data from this feature.

**Configuration required**: none (no env vars). Stat and ailment defaults go in `src/content/config.ts`.

### The roster (drafted, for your approval)

Each star keeps its line's skill and passive and adds the twist shown. A 3★ keeps its 2★ twist. Stats and
skill numbers are set at build time from cost peers (character-builder skill).

| Line (rarity, class) | 1★ | 2★ | 3★ |
|---|---|---|---|
| Hedge Witch (common, mystic) | **Wither**: magic damage to her target, whose attacks deal less for 3s. **Bitter Eye**: her spells seek the enemy in range with the most hex stacks. | **Cunning Woman**: Wither also hits one enemy beside the target. | **Wise Woman**: each time an enemy she hexed bursts, she gains mana. |
| Crow Witch (common, marksman) | **Scatter Crows**: crows peck the 3 nearest enemies for magic damage. **Carrion Eye**: her attacks deal more for each hex stack on the target. | **Rook Witch**: crows peck 4 enemies, twice each on one already hexed (still 2 stacks per enemy per cast). | **Raven Mother**: a crow that kills flies on to the next nearest enemy. |
| Bog Crone (rare, vanguard) | **Mire**: roots every enemy next to her for 1.5s (each is a target, so each is hexed). **Old Bones**: each hex stack on an attacker cuts its damage to her. | **Mire Hag**: Mire first pulls enemies within 2 cells next to her. | **Fen Mother**: every third hit she takes heals her for each hex stack on enemies next to her. |
| Hearth Witch (unique, mystic, summoner) | **Black Cat**: her first cast calls a black cat familiar; later casts make the cat pounce on the enemy with the most stacks (the pounce is her cast's target, so it hexes). **Nine Lives**: a fallen cat comes back after 6s. | **Hollow Witch**: two cats. | **Mother of Cats**: a pounce also stuns its target for 1s. |
| Cauldron Crone (legendary, mystic) | **Doom Brew**: the enemy with the most stacks bursts now (at exactly 1 with the exactly 3 numbers; at an even count it deals its own fixed magic damage instead), and its stacks go to every enemy within 2 cells. **Coven Mother**: every burst on the field gives her mana. | **Witch Queen**: enemies the brew spreads to are rooted for 1s. | **Queen of Hollows**: Doom Brew bursts every hexed enemy at once. |

**Look**: hooded cloaks, bone charms on cords, crooked staffs, a cauldron for the legendary. The Coven's
visual signature (`FACTION_LOOKS`) is a **bone charm** worn on the body plus a **pointed hood** (a new
headwear mapping in `src/art/human.ts`); each figure gets its own build, head and garb (aged crone, young
hedge witch, stooped bog crone), with growth across stars (more charms, a crown of twigs at 3★). Faction
colour: deep violet with bone white.

**Critical test scenarios**:
- Happy path: 3 Coven units against inert dummies; each cast puts 2 stacks per targeted enemy, the third cast
  bursts for the right damage and clears stacks. Verifies **AC-2**, **AC-3**, **AC-4**.
- No damage still hexes: the Bog Crone's root and a fully shielded target both gain stacks. Verifies **AC-2**.
- Tier gate: the same board with 2, 4 and 6 Coven ids gives no stacks; 1 gives stacks but no burst; two copies
  of one id count once. Verifies **AC-1**.
- No chain: at exactly 5, three enemies in a row at 5 stacks; one burst spreads and bursts its neighbour, which
  does not spread to the third. Verifies **AC-5**.
- Heals less: a hexed healer's heal, lifesteal and shield land cut by stacks × 8%; a revive does not. Verifies **AC-3**.
- Boss: a burst on a boss deals half. Verifies **AC-4**.
- Both sides Coven at different tiers: each side's hexes use its own tier. Verifies **AC-14**.
- Each skill and twist of the roster in battle. Verifies **AC-7**.

## Build plan

The build approach isn't recorded yet (`AGENTS.md` says TBD), so this assumes thin end to end slices
(the Tracer Bullet approach): one witch working in a real battle first, then the rest.

1. Core: `healingTakenMult` and `damageTakenMult` (stats, defaults, snapshot, UI names), applied in `heal()`, the shield effect, the Noon shield and `damage()`. Satisfies **AC-3**.
2. Core: the `hex` ailment (config, piles with `lastHexer` and `fromSpread`), the cast level hook, the burst queue and the spread; event `hexBurst`. Satisfies **AC-2**, **AC-4**, **AC-5**, **AC-14**.
3. Content: the `coven` trait (exactly 1, 3, 5) with `hex` blocks, `content.ts` validation, faction colour, emblem, `FACTION_HUE`, `FACTION_LOOKS` entry and the hood mapping. Satisfies **AC-1**, **AC-12**.
4. UI: trait panel, recruit pips and library for 1, 3, 5; enemy Coven tier on the fight card. Satisfies **AC-13**.
5. Slice one: the Hedge Witch line with `mostHexed` targeting and `onHexBurst` (3 units, figures, sprites, `SIGNS`), playable in a run. Satisfies **AC-7**, **AC-8**, **AC-9**.
6. Render: the rune ring with stack marks and the violet burst flash, through the ink patch. Satisfies **AC-6**.
7. The Crow Witch line (stack scaled amount) and the Bog Crone line (attacker damage cut). Satisfies **AC-7**, **AC-8**, **AC-9**.
8. The black cat in the forge (shape, paint, skeleton, motion), then the Hearth Witch line. Satisfies **AC-7**, **AC-8**, **AC-9**.
9. The Cauldron Crone line. Satisfies **AC-7**, **AC-8**, **AC-9**.
10. Balance: `factions`, `power`, `stars`, `evolutions`, `sim`, then `match-model`; act budgets retuned if needed; before and after in `docs/PLAN.md`. Satisfies **AC-10**, **AC-11**.
11. `npm run check` green and a `docs/PLAN.md` entry. Satisfies **AC-12**, **AC-13**.

## Consequences

**Positive**:
- A counter to healers and big tanks, which no faction has today.
- A splash option at exactly 1, and a new trait shape (odd counts).
- Two reusable stats for items and later units; the ailment system gains a fifth element.

**Negative / tradeoffs**:
- An eighth faction spreads the shop thinner; expect the bot's win rate to drop and the act budgets to need
  another cut.
- (No longer true since 2026-12-26.) Odd only is harsh: buying a fourth witch switches the trait off, and the greedy bot and enemy bands will
  often sit on even counts. The active tiers must pay more to make up for it.
- Percent of max health bursts are strong against tanks; bosses take half, and the boss budget may still need
  a check.
- Ailments widen from speed only per stack values to two more stats.

**Neutral**:
- Traits count distinct ids, so a 1★ and a 2★ of the same line count as two Coven units.
- The Cauldron Crone bursts even at exactly 1, using the exactly 3 numbers.

## Follow-up

- [ ] Approve or change the roster table (names, skills, twists) before slice one.
- [ ] Assumed: stacks share one 12s timer (5s in the first draft: a lone caster casts about every 10s, so her hex fell off before her next cast); per stack values are the same at every tier.
- [ ] Assumed: the hex boosts damage from every source after armor, true damage and ailment ticks included.
- [ ] Assumed: bosses take half from a burst.
- [ ] Assumed: a dead hexer still gets credit for a burst it set up.
- [ ] Assumed (changed at build): the black cat is a hand drawn pixel sprite built like the wild boar (`src/art/sprites/units/black_cat.ts`), not a forge sculpt: the forge has no four legged rig yet. Its hidden 3D stand in is a small figure, like the boar's.
- [ ] Assumed (build): a newly called cat pounces in the same cast, and the Hearth Witch's own curse lands on the target even when no cat stands. Nine Lives is a summon placed 6s later (`summon.delaySec`).
- [ ] Assumed (build): Doom Brew bursts only an enemy that carries hex; with none hexed, the cast only hexes its target. The Cauldron Crone line has 60 max mana, so a lone Crone casts before her own 12s hex runs out.
- [ ] Assumed (balance): exactly 1 puts 4 stacks a cast and its stacks count double (`hex.perStackMult` 2), since 2 stacks measured 3.7% a slot against the 8 to 14% solo band; the burst is 14% at exactly 3 and 16% at exactly 5 (10% and 12% measured under the band). Numbers in `docs/PLAN.md`.
- [ ] Assumed (build): the Crone line's sprites carry the kit's back pack (it still reads as a tool pack; a real cauldron needs a new back piece in the kit), a spear for the Bog Crone (a hand axe is a Northmen mark), and no shinobi black.
- [ ] Assumed: faction id `coven`, display name "The Coven", colour deep violet with bone white.
- [ ] Assumed: unit stats and skill numbers come from cost peers at build time.
