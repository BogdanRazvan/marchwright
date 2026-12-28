# Marchwright

A single player roguelike autobattler, browser first. `README.md` explains the game, the
architecture and every command; `docs/PLAN.md` holds the design and a dated log of each change.

## Stack

- **Language / Runtime**: TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Node 22.12 or newer
- **Framework**: Vite 8, React 19, Zustand 5, Three.js for the battlefield (`src/render3d`)
- **Key dependencies**: Vitest 5, ESLint 10 with typescript-eslint 8, Prettier 3, `tsx` for the CLI tools
- **Package manager**: npm
- `npm run typecheck` uses TypeScript 7 (the `typescript7` alias); plain `typescript` 6 is only the ESLint parser.

## Build approach

<TBD, set by /scope>

## Commands

```bash
npm install
npm run dev                      # http://localhost:5173
npm run check                    # typecheck + lint + all tests: the gate
npm test                         # Vitest only
npm run sim -- --runs 500        # runs by the player bot (`playerBot.ts`, the user's own rules); `--bot plain` for the old one
npm run evolutions               # the two evolution paths of each line, mirror matches
npm run factions                 # each faction tier as team power, against its budget band
npm run stars                    # each evolution's step over its base, and same star spread
npm run comps                    # teams by number of tanks: stacking tanks must not pay
npm run power                    # each unit's power in mixed teams against its cost peers
npm run roster                   # units, bonus tiers, factions and bot runs on all cores; `--only units` etc. for one part
npm run items -- --seeds 4 --matches 5000  # each item by holder role: within ±0.15 of its tier, tiers in order
npm run battle -- --seed 3       # one headless battle
npm run gauntlet                 # difficulty: the user's own warbands against each act's enemies (docs/playtest/warbands.json)
npm run bosses                   # act bosses per skill, for the bot's warbands: to compare bosses of one act, not to set how hard they are
npm run warlords                 # player bot runs won led by nobody and by each warlord
npm run pit -- --runs 500        # Fighting Pit: greedy drafter against the opponent, 45 to 55%
```

## Specs

Stored in `docs/specs/`. Format: `docs/specs/NNNN-title.md` (or a `NNNN-title/` folder with
`index.md`, `rationale.md`, `verify.md`). Reviews go in `docs/reviews/`.

## Rules

- `src/core` is pure and deterministic: no React, Three.js, DOM, content imports, `Math.random`,
  `Date` or `Math.pow/exp/sin`. ESLint and `tests/purity.test.ts` enforce it. All randomness goes
  through the seeded `Rng`.
- Everything tunable is data in `src/content` (`config.ts` holds the global numbers). Each
  character is one file, `src/content/characters/<faction>/<id>.ts`, listed in `index.ts`.
- A character's 3D look includes `looks.figure` (spec 0016, `src/art/figure.ts`): its build, built head
  and garb. A new or changed character needs its own silhouette and face; `tests/figures.test.ts`
  fails on a repeat.
- People render with the CC0 Quaternius kit (spec 0021, `public/models/quaternius-humans/`):
  `humanFromLooks` (`src/art/human.ts`) picks body, outfit pieces, hair and tints from `looks.figure`,
  and `src/render3d/humans.ts` builds the rig. Robots, skeleton heads and riders stay on KayKit.
  New figure hair or headwear needs a mapping in `human.ts`. The character engine (spec 0022) adds
  two-colour cloth through `T_*_Mask.png`, skin tone and body shape (`shapeOf`, `SHAPE_SPAN`).
- Each faction has a visual signature (spec 0035, `FACTION_LOOKS` in `src/art/factionLooks.ts`): a new
  character's sprite shows one of its faction's marks and none of another's; a new faction adds its
  entry. `tests/factionLooks.test.ts` enforces it.
- Each faction also has one silhouette piece no other faction has (spec 0130, `FACTION_KIT` in
  `src/art/sprites/kit/factions.ts`): a hood, a mantle, wings, a plinth or a chest mark the sprite
  engine adds to every frame of its units. A new faction adds its entry; `tests/factionSilhouettes.test.ts`
  enforces it.
- The Barrow Host's sprites come from `undead()` (spec 0131, `src/art/sprites/kit/undead.ts`):
  a `skeleton`, `ghost` or `rot` body posed from joints. A new Barrow unit uses it.
- The Frostborn's (`northmen`) sprites come from `frostborn()` (spec 0139, `src/art/sprites/kit/frostborn.ts`):
  a `warrior`, `maiden` or `seer` body. The pose and animation code both kits share is `kit/joints.ts`; a
  new faction kit builds on it. No two units may share a body (`tests/spriteBodies.ts`).
- The Oathbound's (`templars`) sprites come from `templar()` (spec 0140, `src/art/sprites/kit/templar.ts`): a `knight`, `yeoman`
  or `cleric` body, on foot or on a horse (`kit/warhorse.ts` dresses it). Their
  siege engines come from `siege()` (spec 0141, `kit/siege.ts`).
- The Eastern Dynasty's (`empire`) sprites come from `dynasty()` (spec 0142, `src/art/sprites/kit/dynasty.ts`): a `shinobi`,
  `samurai`, `robe`, `monk`, `wrestler` or `fox` body.
- The Bramble Pact's (`bramble`) sprites come from `bramble()` (spec 0143, `src/art/sprites/kit/bramble.ts`): an `imp`,
  `dryad`, `crone`, `stalker`, `lord` or `hedge` body, and `bloom` 1 to 3 for the star.
- The Amberwood's (`elves`) people and Great Stag come from `elven()` (spec 0144, `src/art/sprites/kit/elven.ts`): an `archer`,
  `ranger`, `dancer`, `weaver`, `hunter` or `stag` body, and `wild` 1 to 3 for the star. Their oaks come from
  `oaken()` (spec 0145, `kit/oaken.ts`); their boars are drawn apart. Elves wear autumn amber and pale birch leather, never
  green or brown leather: those are the Bramble Pact's.
- The Deepforge Dwarves' (`dwarves`) people come from `dwarven()` (spec 0146, `src/art/sprites/kit/dwarven.ts`): a `smith`, `miner`,
  `gunner`, `tinker`, `king`, `bombardier` or `pilot` body, each with its own beard. Their machines come from `walker()`,
  `turret()` and `greatCannon()` (`kit/dwarfWorks.ts`); a machine's driver and the pilot who climbs out of it share one head.
- The Sun Sultanate's (`sultanate`) sprites come from `sultan()` (spec 0147, `src/art/sprites/kit/sultan.ts`): a `rider`, `runner`,
  `warden`, `priestess`, `binder`, `vizier` or `djinn` body, and `star` 1 to 3. Camels are `drawCamel()` (`kit/dromedary.ts`), spirits
  `drawSpirit()` (`kit/jinn.ts`).
- The Coven's (`coven`) sprites come from `witch()` (spec 0148, `src/art/sprites/kit/witches.ts`): a `broom`, `crow`, `hag`, `cats` or
  `cauldron` body, and `star` 1 to 3. Cats, crows and the toad are drawn in `kit/familiars.ts`; the Black Cat is `familiarCat()`.
- The Legion's (`legion`) sprites come from `legionary()` (spec 0149, `src/art/sprites/kit/legion.ts`): a `wall`, `thrower`, `officer`,
  `blade`, `bearer` or `general` body, and `star` 1 to 3. The standards they plant are `plantedStandard()`.
- The Orc Warbands' (`orcs`) sprites come from `orcish()` (spec 0150, `src/art/sprites/kit/orcish.ts`): a `reaver`, `hurler`, `rider`,
  `shaman`, `gut` or `boss` body, and `star` 1 to 3. War wolves are `drawWolf()` (`kit/warwolf.ts`), the totems `totem()`.
- The Grand Carnival's (`circus`) sprites come from `carnival()` (spec 0151, `src/art/sprites/kit/carnival.ts`): a `clown`, `strong`,
  `flyer`, `fire`, `tamer` or `master` body, and `star` 1 to 3. Lions and the bear are `performingLion()` and `dancingBear()`
  (`kit/carnivalBeasts.ts`).
- The Moonbound's (`moonbound`) sprites come from `moonfolk()` (spec 0152, `src/art/sprites/kit/moonfolk.ts`): a `hunter`, `farm`, `runner`,
  `seer`, `brute` or `alpha` body, and `star` 1 to 3. What each turns into (`WOLF_FORMS`) comes from `werewolf()` (`kit/werewolf.ts`).
- The Dragon Cult's (`cult`) sprites come from `cultist()` (spec 0154, `src/art/sprites/kit/cultists.ts`): a `votary`, `scale`, `breath`,
  `kobold`, `cart`, `hoard` or `rider` body, and `star` 1 to 3. Dragons, the riders' wyverns, skin wings, fire and the egg are drawn in
  `kit/dragons.ts` (`drawDragon()`, `skinWing()`, `flame()`, `breath()`).
- The Mirror Order's (`mirror`) sprites come from `mirrorfolk()` (spec 0155, `src/art/sprites/kit/mirrorfolk.ts`): a `ward`, `shard`, `lens`,
  `sister`, `echo`, `glass` or `sliver` body, and `star` 1 to 3. Mirrors are `looking()`, cut glass `crystal()` and the split light's colours
  `PANES` (`kit/mirrorHeads.ts`).
- The Living Library's (`library`) sprites come from `libraryfolk()` (spec 0156, `src/art/sprites/kit/libraryfolk.ts`): a `quill`, `stacks`,
  `note`, `snail`, `errata`, `worm`, `wyrm`, `dragon`, `ink`, `tale` or `paper` body, and `star` 1 to 3. Folded paper is `fold()`, print
  `written()`, books `openBook()` and `shelf()` (`kit/libraryHeads.ts`).
- The Hourglass Monks' (`hourglass`) sprites come from `hourfolk()` (spec 0157, `src/art/sprites/kit/hourfolk.ts`): a `clock`, `seer`,
  `sand`, `moth`, `dial`, `age` or `shade` body, and `star` 1 to 3. Clock faces are `dial()`, glasses `hourglass()` and moth wings
  `mothWing()` (`kit/hourHeads.ts`).
- The Chess Court's (`chess`) sprites come from `courtfolk()` (spec 0158, `src/art/sprites/kit/courtfolk.ts`): a `pawn`, `rook`, `knight`,
  `bishop`, `queen` or `royal` body, `star` 1 to 3, and a `side`, ivory or ebony. Turned pieces are `turned()`, squares `checkered()`, carved
  horses `horseHead()` and battlements `crenels()` (`kit/courtHeads.ts`).
- The Dreamwalkers' (`dream`) sprites come from `dreamfolk()` (spec 0159, `src/art/sprites/kit/dreamfolk.ts`): a `drowser`, `waker`, `mare`,
  `flock`, `dune`, `vigil` or `woolly` body, and `star` 1 to 3. Wool is `wool()`, horns `ramHorn()`, patchwork `patches()`, cushions
  `pillow()` and open eyes `openEye()` (`kit/dreamHeads.ts`). They all wear the nightcap.
- The Unlit's (`unlit`) sprites come from `snufffolk()` (spec 0160, `src/art/sprites/kit/snufffolk.ts`): a `soot`, `thief`, `maw`, `pale`,
  `dusk` or `ashen` body, and `star` 1 to 3. Candles are `candle()`, lanterns `lantern()`, smoke `smoke()`, mouths `gullet()` and night skies
  `farStars()` (`kit/snuffHeads.ts`). They all keep a candle at the shoulder.
- Faction and class icons (spec 0168) are one simple mark on a solid coin, round for factions and square for classes: `TRAIT_MARKS` in
  `src/art/traitMarks.ts`, written by `npm run trait-art`. A new faction adds its entry; `tests/traitMarks.test.ts` enforces it.
- Every ranged unit shoots a pixel drawing of its own (spec 0167, `src/art/shots/<faction>.ts`, flown by `src/render3d/shots.ts`); a new
  one needs an entry unlike any other, and `tests/shots.test.ts` enforces it. The smear of a blow, the fall of the dead and the point a shot
  leaves from are added to every sprite by `finish()` (`kit/swing.ts`): a kit draws poses only, no effects.
- The forge (spec 0024, `src/forge/`, drawn by `src/render3d/forge.ts`) is the own character engine:
  distance-field modelling, its mesher, paint, skeleton and keyed motion. Only the units in
  `SCULPT_PILOT` (`src/art/sculpt.ts`) use it so far.
- The ink look (spec 0017) is tuned in `INK` in `src/render3d/ink.ts`; a new material on characters or
  the arena goes through the ink patch, or it renders smooth and stands out.
- The UI is ink on paper (spec 0085): use the `--pm-*` tokens and the shared `.plate` and `.btn`
  classes in `src/ui/styles.css`; no dark panels, black shadows or gold buttons.
- Tooltip numbers come from tokens like `{0.0}` that resolve against the data; never type a number
  into a description by hand.
- Every time in a text is marked, `[time:{0.intervalSec}s]`, so it shows bold with the timer icon.
- Ailment damage reads one way everywhere: `[frost:{0.1.perSec}] for [time:{0.1.durationSec}s]` gives "40 frost/s for 3s"
  (`burn` and `bleed` alike). `tests/skillText.test.ts` fails on any other wording.
- Poison's damage is fixed: every stack deals `ailments.poison.dps` (25 a second), 20 stacks at most, all gone 4s after the last one. A source says
  only how many `stacks` it adds, and the same token reads "2 poison stacks". Balance a poisoner by its stacks and its other stats. Plague Flask's
  `worsen` raises every stack on its target to 35.
- An act has exactly three bosses (spec 0153): units with five `bossSkills` and `hiddenSkills(id)` as their skill, drawn at `scale: 2`. No
  text outside the fight names a boss's skills. The boss floor is the last entry of the act's tables; tune with `npm run gauntlet`.
- Units walk in straight steps only and block each other: take steps from `WALK_STEPS` (`src/core/terrain.ts`), never a diagonal.
  Reach stays Chebyshev, so a diagonal neighbour can be hit. `tests/walking.test.ts` enforces it.
- Percent raises add up; percent debuffs multiply on what is left, stacks of one debuff adding up first (`pctScale` in `src/core/units.ts`).
  Two different debuffs never share a buff `id`: the second would replace the first.
- Enemies get no hidden stats: `enemyStatMult` stays 1 (`tests/enemyStars.test.ts`). Make a floor harder with `battleBudget`, `extraUnits`,
  `enemyItems` and `itemTier`, a boss with its escort and its own printed stats. Only trials and a siege's lord add a percentage, and both say so.
- Classes (specs 0030, 0169): Vanguard, Blade, Mystic, Herald, Marksman. Mystics and Heralds are the casters: ask `isCaster(def)`
  (`src/core/units.ts`), never `class === 'mystic'`. A Herald's bonus never heals, shields or gives mana.
- Every pair of components makes one tier 2 item (spec 0161): a new component needs a recipe with each other one. Item effects are shares
  of a stat, never flat damage, and relics are never rolled or traded at a smithy.
- Trials (spec 0162) are config patches in `src/content/trials.ts`, each a handicap for the player alone. Read numbers a trial may change from the
  store's `ctx` (`useGame()`), never from `gameCtx`, and spread `fightTrial(ctx)` into every new `BattleInput`.
- Warlords (spec 0163, `src/content/warlords.ts`) are patches over the trial's, plus fight `triggers` and a `traits` rule. Get a run's
  context with `forRun(ctx, run)`, spread `fightWarlord(ctx)` into the `BattleInput` of the player's own warband only, and pass
  `ctx.warlord?.traits` to `teamTraits` for the player's board.
- God factions (spec 0173, `src/content/gods.ts`) are traits of `kind: 'god'` that no line has: `OwnedUnit.god` marks a unit. Count them with
  `withGods` after `teamTraits`, and build a player's `BattleUnitSetup` with `payGods(ctx, s, units)`, or its gods stay out of the fight. Every
  effect is in `src/core/battle/gods.ts`, on a `GodRule`: gods bend a rule, never a stat boost.
- A line owned at 3★ is finished: nothing offers it any more (`openLines` in `src/core/run/offers.ts`). Anything new that hands out a unit
  draws from `openLines(ctx, s)`, never from `s.pool.lines`.
- The daily run (spec 0164, `src/core/daily.ts`) is `RunState.daily`, the day it belongs to: it has its own save slot and never gets fresh
  battle dice. Anything random added to a run must come from its seeded streams, or the daily stops being the same for everyone.
- Before rebalancing, read `docs/playtest/fight-stats.md` (batches the user saved from the testing area,
  spec 0078) and the `misses` in `docs/playtest/match-model.json`. After a balance change, run
  `npm run match-model`: the even-match bank only keeps matches measured on the current balance.
- How hard the game is gets tuned with `npm run gauntlet`, never the bot's win rate: the bot won 6% of its runs while the user
  found every boss trivial. The user's strong warbands should win about 80, 70 and 60% against the bosses of acts 1 to 3.
- Balance is checked with numbers, not feel: run the matching tool (`sim`, `evolutions`,
  `factions`, `stars`, `comps`) before and after a tuning change, and record the before and after
  in `docs/PLAN.md`.
- Faction trait work follows `.agents/skills/faction-builder/SKILL.md`.
- A capped stacking buff (`maxStacks`, `atCap`, like the Orcs' `bloodlust`) takes its cap from the team's
  active trait tier (`stackRule` in `simulate.ts`), so a unit's own grant of the same buff never passes it.
- Adding or changing a unit follows `.agents/skills/character-builder/SKILL.md`.
- Tests live in `tests/*.test.ts`; `tests/helpers.ts` has battle setup helpers and inert test units.
- Commit messages read `<Change name>: <what it does>`, and the follow up is
  `<Change name>: address review findings`.

## Git

- integration: on
- branch: work directly on `main`, never create branches (solo dev)
- commit: per task, after verify passes

## Context files

<!-- Nested AGENTS.md files are listed here as they are created -->

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
