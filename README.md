# Marchwright

A single-player roguelike autobattler. Climb a branching map of battles, elites, fighting pits, events, rest
sites and treasure to the act boss. Position your units before each fight, equip and combine items,
then watch the battle resolve on its own. Two acts are playable: beat act 1's boss and the warband
marches on into act 2, The Eastern Road (floors 16 to 30), ending at the Iron Shogun. After each battle you get recruit points for that round only, to spend on
several 1 star units from an offer of five. Three identical units evolve into a unit one star higher
(up to 4 stars, so a 3 star unit takes nine 1 star ones), and you pick one of two options. A unit's
rarity (common, rare, unique, legendary) is how likely it is to be offered: the run opens on common
and rare, and higher rarities grow likelier floor by floor. Extra board slots can be bought with gold.

## Run it

Requires Node 22.12 or newer.

```sh
npm install
npm run dev          # http://localhost:5173
```

| Command                                 | What it does                                                                                                            |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                           | Vite dev server                                                                                                         |
| `npm run desktop`                       | The dev server in the desktop window (Electron); `-- --built` shows the production build                                |
| `npm run desktop:build`                 | The packaged game for this system in `release/`; `--smoke` makes it check itself and exit                               |
| `npm run build`                         | Typecheck (TypeScript 7) and production build to `dist/`                                                                |
| `npm test`                              | Vitest: core rules, content, map, battles, items, traits, saves, assets                                                 |
| `npm run typecheck`                     | `tsc` from TypeScript 7 (see "TypeScript versions" below)                                                               |
| `npm run lint`                          | ESLint with type-aware rules, plus the core purity rules                                                                |
| `npm run format`                        | Prettier                                                                                                                |
| `npm run check`                         | typecheck + lint + tests                                                                                                |
| `npm run sim -- --runs 500`             | Headless balance report from the player bot (`--seed N`, `--trial N`, `--warlord id`, `--bot plain`, `--json out.json`) |
| `npm run battle -- --seed 3 [--events]` | One headless battle, optionally dumping the event stream                                                                |
| `npm run gauntlet`                      | Difficulty: real players' warbands against each act's enemies and bosses (`--fights N`, `--stats 1.2`)                  |
| `npm run bosses`                        | Act bosses: win rate per boss and per skill, runs that clear each act                                                   |
| `npm run warlords`                      | Bot runs won led by nobody and by each warlord (`--runs N`, `--only a,b`, `--try drafts.json`)                          |
| `npm run pit -- --runs 500`             | Fighting Pit: a greedy drafter's win rate against the pit's opponent                                                    |
| `npm run factions [-- --trait ember]`   | Faction power report: each tier as team power %, checked against budget                                                 |
| `npm run evolutions [-- --seeds 40]`    | Evolution balance: each line's two paths in mirror matches                                                              |
| `npm run stars [-- --faction templars]` | Star balance: each evolution's step over its base, and same star spread                                                 |
| `npm run comps`                         | Team mix: teams by number of tanks against balanced teams and hard floors                                               |
| `npm run power [-- --stars 2 --size 3]` | Unit power: each unit in random mixed teams against its cost peers                                                      |
| `npm run roster [-- --only units]`      | Whole roster: units, bonus tiers, factions, best team per unit and bot runs, on all cores                               |
| `npm run assets [-- --force]`           | Regenerate placeholder SVGs (skips existing files unless `--force`)                                                     |
| `npm run sprites`                       | Write the pixel sprite preview sheets to `docs/sprites/`                                                                |

## Controls

Mouse for everything. Keys: `W` warband (on the map), `R` recipe book, `L` character library
(also on the title screen), `Esc` cancel or close,
`Enter` start the battle or continue, and during battles `1`/`2`/`3` for speed, `Space` to pause,
`S` to skip, `D` to show or hide the damage report. Click a unit in battle to see its live stats (buffs and debuffs marked), what is on it,
its items and its ability; `Esc` or a click on empty ground closes them.

## Architecture

```
src/
  core/      pure TS rules: rng, battle/, map/, run/, effects/, content index, text templates
  content/   typed data: units, abilities, traits, items, recipes, events, acts/act1, config
  render3d/  Three.js battlefield and UI figures: plays back battle events, never decides outcomes
  ui/        React screens and components, Zustand store, theme.ts (the one palette)
  platform/  Platform interface (the store all saves and settings go through) + its browser and desktop versions
  assets/    SVGs keyed by content ID + manifest.ts (placeholder fallback)
  tools/     sim CLI, balance bot, battle CLI, asset generator
tests/
```

- **The core is pure and headless.** Nothing in `src/core` imports React, Three.js, the DOM, content or
  any browser API, and it never calls `Math.random`, `Date` or `Math.pow/exp/sin`. ESLint enforces
  this on `src/core/**`, and `tests/purity.test.ts` checks it as well.
- **Determinism.** All randomness goes through a seeded mulberry32 RNG. A run keeps one RNG state per
  stream (`map`, `draft`, `rewards`, `offers`, `events`, `enemies`, `pit` and more), so rolling an inn's
  offers can't change the map. Battle seeds are `hash(runSeed, nodeId, attempt)`. The same seed and the same decisions
  give the same run, byte for byte.
- **Fixed-timestep battles.** `simulate(input, ctx)` runs at 20 ticks per second and returns a typed
  event stream (`unitMoved`, `attack`, `abilityCast`, `damage`, `heal`, `shield`, `statusApplied`,
  `unitDied`, `battleEnded`, ...). The renderer advances a tick cursor and interpolates. Speed
  (1×/2×/4×) only changes how fast ticks are consumed. A run stores the battle input, not the
  events; the UI re-simulates for playback, so reloading mid-battle replays the same fight.
- **The run is a reducer.** `applyAction(ctx, state, action)` returns a new `RunState` or an error.
  The UI and the balance bot dispatch the same `PlayerAction`s.
- **Saves.** `RunState` is plain JSON with a `version`. `loadSave` parses, converts an older run step by
  step (`MIGRATIONS` in `src/core/run/migrations.ts`), and checks structure and content references. A run
  that can't be opened is kept, with a notice on the title. The UI autosaves after every action, which
  includes every node transition. Raising `RUN_STATE_VERSION` needs a step or an entry in `BREAKS`, and
  `npm run save-example` for the tests.
- **Platform seam.** Saves, achievements and the clock go through `src/platform/Platform.ts`. In the
  browser they are in `localStorage`; the desktop game writes files (`electron/files.ts`), one folder for each Steam account.
- **Achievements.** `src/content/achievements.ts` lists them with their rules, and `earned` (`src/core/achievements.ts`) works out what an
  action earned from the run before and after it. An id is permanent once Steam has it; a new one also goes in `tests/fixtures/achievements.json`.
  `npm run steam:achievements` prints the list for the Steamworks form.
- **Steam.** Only `electron/steam.ts` talks to it, and the game plays the same without it (`--no-steam` skips it). It needs Valve's
  own file, which is not in the repo: copy `redistributable_bin` from the Steamworks SDK into `vendor/steam/`. Builds use Valve's test
  app (480) unless `STEAM_APP_ID` is set, and only a build with our own ID relaunches through Steam.
- **Log.** The desktop game writes errors, the page's too, to `logs/main.log` in its data folder (`electron/log.ts`), without the home folder or
  Steam IDs. Settings has a "Report a problem" button that opens that folder and copies the version, system and graphics card. Nothing is sent.
- **Testing area.** Only the dev server shows it. The desktop game does when it is started with `--testing`.
- **Uploading to Steam.** `.github/workflows/steam.yml`, started by hand, checks the game, builds both systems and uploads them to the private `beta` branch
  (`src/tools/steamUpload.ts`). `docs/steam-setup.md` has what must be set up in Steamworks and GitHub first.
- **Friend status.** `src/ui/presence.ts` says what is played and `electron/presence.ts` turns it into Steam's keys. The texts are in
  `steam/presence.vdf`, which is uploaded to Steamworks by hand: after adding or renaming a warlord, change it and upload it again.

## Content is data

Everything tunable lives in `src/content` (`config.ts` for global numbers) and is validated at
startup by `buildContentIndex` (`src/core/content.ts`). A content mistake throws a `ContentError`
listing every problem, and `npm test` catches it too.

Abilities, items and traits share one effect system (`src/core/effects/types.ts`):

- **Effects:** damage, heal, shield, stun, buff/debuff, damage over time, taunt, gain mana, dash,
  extra attack, revive.
- **Targeting:** self, current target, event source/target, lowest HP or HP% (optionally within N
  cells), area around self/target, N random, all, nearest to the target.
- **Triggers:** `onBattleStart`, `onInterval`, `onAttack`, `onAttackHit`, `onAbilityHit`, `onCast`,
  `onDamaged`, `onDodge`, `onLowHealth`, `onDeath`, `onKill`.

Tooltip numbers are never typed by hand. Descriptions use tokens that resolve against the data, for
example `{0.0}` is step 0 / effect 0 of an ability, and `{0.0.0}` is trigger 0 / step 0 / effect 0 of
an item.

### Factions and classes

Every unit counts toward two traits (`src/content/traits.ts`, spec 0030): its faction and its class.
Traits count distinct units on the board; a threshold is `atLeast` (default) or `exactly`, and the
highest one met applies. Most bonuses reach the whole team; some give the trait's own units more.

| Trait           | Kind    | Rule      | Bonus                                                              |
| --------------- | ------- | --------- | ------------------------------------------------------------------ |
| The Oathbound   | faction | 2+, 4+    | armor and magic resist for all your units                          |
| Eastern Dynasty | faction | exactly 3 | attack speed for all; more, plus dodge, for its own units          |
| Vanguard        | class   | 2+, 4+    | a shield at battle start for all; Vanguards get more at 4          |
| Blade           | class   | 2+, 4+    | a chance to strike again for all; Blades roll a second chance at 4 |
| Mystic          | class   | 2+, 4+    | skills may cast twice for all; at 4 Mystics more, and more mana    |
| Herald          | class   | 2+, 4+    | each cast readies your strongest attacker for one big hit          |
| Marksman        | class   | 2+        | more attack damage per cell to the target for all                  |

Damage types: physical (reduced by armor), magic (reduced by magic resist), true (never reduced).
`armorPen` / `magicPen` ignore a share of the target's resistance. Damage over time comes in four
elements (`src/content/elements.ts`): fire (damage), poison (less damage, slows movement), frost
(even less, slows attacks and movement) and bleed (damage per cell the target moves). Other
mechanics: stealth (cannot be picked as a target; breaks on landing an attack), root/entangle (no
moving), knockback, summons (`pool: 'summon'` units such as the Sentry Turret; they never keep a
team alive) and `farthest` targeting for back-row dives.

`npm run factions` measures every tier as team power: the +X% health and damage on the whole team
that wins as often as the bonus. Power per committed unit must sit in the band for its shape
(at least 3 to 5.5%, exact 4 to 7%, deep 7+ units 6 to 10%, solo 8 to 14%).

### Evolution paths

Every role evolves along two paths, each with its own stat shape, a signature passive
(`abilities.passive` in the character file) and its own weapon family in 3D:

| Role     | Path A                                     | Path B                                         |
| -------- | ------------------------------------------ | ---------------------------------------------- |
| Tank     | Bastion: armor, shields adjacent allies    | Vanguard: damage and speed, heals from blows   |
| Fighter  | Duelist: fast, every 3rd attack hits twice | Juggernaut: health, second wind when low       |
| Marksman | Sharpshooter: range, heavy %max-HP shots   | Skirmisher: rapid fire, shots ricochet         |
| Caster   | Arcanist: ability power, recovers mana     | Mystic: sturdy, heals the weakest ally on cast |

`npm run evolutions` pits the two paths of every line against each other in mirror team fights; keep
each pair within a ±0.08 health margin by tuning the evolved characters' stats in their files.

`npm run stars` measures each evolution against its base: the extra health and attack damage the base
would need to fight as well (the step). Every step must be at least +100% (`tests/stars.test.ts` checks
it), each star level's median at least +115%, and units of the same stars and cost stay within ±0.30 of
each other in mirror fights (spec 0009). Summoners and ally buffers are reported but not held to these
yet (their strength can't grow with stars by numbers alone).

`npm run comps` checks team mix: random teams with 0 to 5 tanks against balanced teams (2 tanks) and
the hard floors. An all tank team must not beat balanced teams or the best mixed team
(`tests/comps.test.ts`, spec 0012).

`npm run power` finds units too strong or too weak for their cost: random teams of one star level
(traits on, no items) fight each other, and a logistic fit scores each unit. It flags units beyond
±0.25 of the units with the same cost. Run it at `--size 5` and `--size 3`: a unit flagged at both is a
clear case.

### Characters: one file each

Every unit (the ones you recruit, enemies, the boss, summons) is one file,
`src/content/characters/<faction>/<id>.ts`, listed in `src/content/characters/index.ts`. The type
in `src/content/characters/define.ts` documents every field. A file holds:

- **looks**: body, gear (props), animation clips, colours (hue, accent, tone, gilded metal), height,
  projectile and how its blows feel. `src/art/look3d.ts` reads it.
- **stats**: health (`maxHp`), `armor` (reduces physical damage: basic attacks and bleed),
  `magicResist` (magic armor: reduces magic damage, and burn, poison and frost), move speed, turn
  speed (degrees per second), attack damage, attack speed, range (1 = melee, else cells), mana.
- **abilities**: `cast`, what it casts when its mana is full (numbers given as lists are per star),
  and an evolved unit's `passive`. Evolutions cast their base character's ability object.
- **upgrade**: what three of it evolve into, one character or two for the player to pick.
- **stars**: 1 to 4, how many times it has evolved plus one.
- **rarity**: how likely it is to be offered (`config.economy.rarityOdds`, by floor). Only 1 star
  characters are offered; evolutions keep their base character's rarity.

To add a character, write its file (copy one of the same role) and add it to `index.ts`. Upgrades
must be one star higher with the same faction, role and rarity; `npm test` checks this and that
every file is listed. Optionally add it to an act's `enemyPool`/`elitePool`, and run `npm run assets`.

### Adding an item and recipe

Add a `combined(id, name, [inputA, inputB], description, { stats, triggers })` entry in
`src/content/items.ts`. The recipe is derived from its inputs, and the stats are both inputs' stats
plus any extras. A higher-tier item is the same thing with tier-2 inputs. The validator requires
`tier = max(input tiers) + 1`, and every screen walks the recipe graph without a tier cap. Every pair
of the 8 components must make an item, so a new component needs one recipe with each of the others.
Draw it in `src/art/itemArt.ts` and run `npm run item-art`. Then run `npm run items -- --seeds 4
--matches 5000`: each item should sit within ±0.15 of its tier's mean.

### Warlords

A run starts with a pick of three warlords, rolled from its seed, or none (spec 0163). Each has one boon and one price, as a config patch laid
over the trial's in `src/content/warlords.ts`. After changing one, run `npm run warlords`: each should win within about
2 points of a run without one. Check with `--ease 20` too: weaker enemies let the bot
win as often as a better player, which shows gaps the plain run hides. `--try drafts.json` compares drafts before you change anything.

### Daily run

One run a day, the same for everyone (spec 0164): the date makes the seed and the warlord, and fights keep the run's own dice. The
score's points are `daily.score` in `src/content/config.ts`. It is saved apart from your own run. The day changes at midnight UTC, and in the
desktop game your first try of a day goes on a Steam table for that day and game version (`electron/board.ts`).

### Trials

Winning a run opens Trial 1, and winning at your highest opens the next (spec 0162). Each is a config patch with its text in
`src/content/trials.ts`, and a run plays with all of them up to its own. After changing one, run
`npm run sim -- --runs 500 --trial N` for it and its neighbours: each should reach no higher a floor than the one before.

### Where items come from

Treasure, inns, the smithy (it trades one of your items, picked at random, for your pick of
three a tier higher), a pick of three after an elite, every second won battle, a 3★ unit's trophy, bosses, sites,
events, quests and detours. Their numbers are in `src/content/config.ts` (`economy`, `places`).

### God factions

Twelve gods (spec 0173, `src/content/gods.ts`), two drawn for each run. From act 2 an event lets one choose a 3★
unit for gold; the unit keeps its faction and class. Each god has a rule at 1, 2 and 3 chosen units, played out in
`src/core/battle/gods.ts`. Prices, how often the event returns and Pip's six blessings are in `config.ts` (`gods`).

### Adding an event

Add an `EventDef` to `src/content/events.ts` and its id to the acts' `eventPool`. An event in a pool
offers 2 to 4 cards (spec 0109), at least one with no requirements so the player can never get stuck,
and usually one that a faction or class on the board unlocks. Build cards from the outcomes in
`EventOutcome` (`src/core/defs.ts`): timed blessings, omens, gambles, duels and fights, picked units.
Try it from the testing area's Places tab, which opens any event by name.

### Adding an act

Write an `ActDef` (map parameters, enemy and elite pools, boss with escort, event pool, budget and
stat curves) and append it to `acts` in `src/content/index.ts`.

## Balance

`npm run sim -- --runs 500` plays full runs with the player bot (`src/tools/playerBot.ts`), which follows the
user's own way of playing: board slots first, then copies and synergies, the recruit row locked for what it can't pay
for yet, ranged units placed with an enemy in reach, items only with more than 15 gold and given to the
class they suit, a few lines taken deep, and the road that pays most, elites included. The report shows win rate, where runs ended, health lost per
floor, and pick and win rates per unit and item. It clears act 1 in just under half its runs and wins about 15%, so judge difficulty with `npm run gauntlet` (see `docs/PLAN.md` for the latest numbers).
`--bot plain` plays the old naive bot, which reports before 2026-12-27 used; `bosses` and `roster` still do.

## 3D battlefield (prototype)

Battles render in 3D with Three.js (`src/render3d`): a lit 8x8 stone board (size and halves in `src/core/board.ts`; the arena and camera follow it), real-time shadows, braziers,
and skinned, animated characters from **KayKit Adventurers and Skeletons by Kay Lousberg (CC0)**,
in `public/models/kaykit/` with their licence files. Bows and the spear come from **KayKit Fantasy
Weapons Bits (CC0)** in `public/models/kaykit-weapons/`, and riders sit on the horse from **Quaternius's
LowPoly Animated Animals (CC0)** in `public/models/quaternius/`. The arena is built from **KayKit Dungeon
Remastered (CC0)** in `public/models/kaykit-dungeon/`. The icons of the places on the act map are from
**Game-icons.net by Lorc, Delapouite and contributors (CC BY 3.0, https://game-icons.net)**, in
`src/ui/nodeIcons.ts` (spec 0063). The battle and the board are drawn in the pixel
look (specs 0025, 0026): the scene renders at low resolution through an orthographic camera, outlined,
mapped to a 32 colour palette with a light dither, and scaled up with hard edges; the mouse wheel changes
the pixel size. Marshal, Archmage and Genin are hand-made pixel sprites (`src/art/sprites/`, preview
sheets with `npm run sprites`); every other unit is its 3D model, pixelated. The character library and
portraits still use the ink look (spec 0017). Each character's file sets its body, visible gear, animation
clips, recolour and height (`looks`); `src/art/look3d.ts` reads it.

Characters also get procedural surface detail in their shader (cloth and wear mottling, micro bump,
varied roughness, grounding shade at the feet) and a star aura (`src/render3d/aura.ts`): glow at
2 stars, orbiting motes at 3, a rising halo at 4 stars and for bosses. Battles layer procedural
motion over the skeletal clips: staggered drop-in, melee lunges, hit knockback and squash, cast
lift, hit-stop on heavy blows, a camera shake, and a victory hop.

Attack and ability clips are scheduled ahead of time (the battle is precomputed): each starts early
enough that its contact frame, measured per clip in `src/render3d/clipTiming.ts`, lands on the tick
the core resolves the blow, and the target flinches on that same frame.

The **character library** (`src/ui/screens/Library.tsx`, `src/render3d/UnitViewer.ts`) lists every
unit with faction and rarity filters, a draggable 3D turntable with animation buttons, full stats,
the ability, and clickable evolution links.

Movement: units walk at 1.6 cells/s, straight up, down, left or right, never diagonally (`WALK_STEPS` in
`src/core/terrain.ts`), and never through another unit, friend or foe: they walk around or wait. They
still attack a neighbour on the diagonal. Leaps, swaps, pushes, tunnels and Chess Court moves are not
walking and keep their own rules. A dash is a charge, not a teleport: the unit sprints cell by
cell at `chargeSpeedMult` × its speed (roots stop it, slows slow it, `chargeMaxSec` caps it), and
whatever its ability does after the dash happens when it arrives.

Attack pacing: `config.battle.attackTempo` (0.72) makes basic attacks slower and proportionally
heavier (damage and mana per hit are divided by it), so damage per second and fight length hold.
`meleeWindupSec` / `rangedWindupSec` / `projectileSecPerCell` set when a swing or shot lands.

## Art

Units have no 2D sprites: every figure, in battle and in the menus (cards, board, bench, library,
tooltips), is the unit's 3D model. `src/render3d/unitStage.ts` keeps one hidden WebGL renderer
and copies each figure into its own small canvas, so dozens of animated figures share a single
GPU context and normal page layering still works. Long lists use cached stills.

Looks are dealt per faction and role (`src/art/look3d.ts`): each unit gets its own body, weapon
loadout, headgear and palette (gear is shared across the KayKit bodies, which use one rig), so no
two units of a group look alike, and an evolution never looks like the unit it came from. Rarity
dresses units up: a cape and headgear from rare, gilded metal from unique. `tests/looks.test.ts`
enforces all of this.

In battle, drag to rotate the camera, use the wheel to zoom and double-click to reset; the view is
kept between battles. Runs keep their feet planted (run cadence follows travel speed), turns are
eased and capped, and all motion smoothing runs on battle time, independent of frame rate.

Attacks are played on a timeline per clip (`src/render3d/clipTiming.ts` holds each clip's measured
cocked and contact frames): ease into the drawn-back pose, a short coil, a fast strike that lands
on the core's hit tick, a brief freeze on impact, then a quick recovery. Hits add a white pop, a
small star at the point of impact and a tick of the camera.

- **Replacing art:** item, node and trait icons are generated SVGs in `src/assets/<kind>/<id>.svg`.
  Replace a file with the same name to change the art; missing art falls back to a generated
  placeholder. Colours live in `src/ui/theme.ts`.

## TypeScript versions

`npm run typecheck` and `npm run build` use **TypeScript 7** (installed as `typescript7`, an npm alias
of `typescript@7`). typescript-eslint doesn't support TS 7 yet (TS 7 has no classic JS compiler API),
so `typescript@6` stays installed only as the parser behind ESLint. Vite and Vitest don't use either.
When typescript-eslint supports TS 7, delete the alias and bump `typescript`.

## Not built yet (seams are in place)

Electron packaging, Steam integration, acts 2 and 3, item tiers 3 and 4, meta-progression (the
`unlocked` flags are already filtered on), sound, localisation, controller support.
