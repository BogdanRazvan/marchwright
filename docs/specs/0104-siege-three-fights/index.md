# 0104. Siege as three fights: the wall, the courtyard, the keep

**Date**: 2026-12-08
**Status**: Accepted (built 2026-12-08)

## Summary

A siege stops being three waves on the same field. It becomes three different fights in a row. First you
storm the wall: your units climb three ladders one at a time, two castle towers rain arrows on you, and
your own catapult throws stones at the defenders. Neither the towers nor the catapult can be hit. Next,
inside the walls, your team stands in the middle and enemies come at it from every side. Last, in the
keep, you fight the lord of the castle (a stronger unit) and his guards. You place your board once. It
heals fully before each fight, and your units move into a set formation for fights 2 and 3. It is all
or nothing: lose any fight and you get the normal loss with no gold. Win all three for a big gold pile,
plus your pick of a good item or a unit that fits your team.

## Requirements

**User stories**:
- As a player, I want a siege to play like storming a castle step by step (climb the wall, fight in
  the courtyard, kill the lord), so it feels like a real siege and not three rounds of the same battle.
- As a player, I want the ladders to be real chokepoints, so where I put my tanks and ranged units
  matters.
- As a player, I want a big reward for winning all three fights, so the risk is worth it.

**Acceptance criteria**:

*The series*
- **AC-1**: Entering a siege rolls three fights at once (seeded, `stream(s, 'enemies')`): the wall,
  the courtyard and the keep, each with its own budget (`config.places.siege.fightBudget`). One prepare
  screen comes before fight 1. It shows the wall and names the three fights in order. After a won fight
  the next one starts from a short siege dialog with one button ("Into the courtyard", "Storm the
  keep"). There is no leave button.
- **AC-2**: Every unit on your board fights each fight at full health (wounds still apply as today,
  `withWound`). Fallen units come back for the next fight.
- **AC-3**: Losing any fight ends the siege like a lost battle: the normal health loss (`healthLoss`
  for the siege node) and no gold or item from the siege. The run goes back to the map. Like any
  fight a place offers as a choice (spec 0059), a lost siege fight never takes you below 1 health, so
  it never ends the run.
- **AC-4**: Winning all three pays `config.places.siege.prizeGold` gold. A dialog then offers two
  cards, and you pick one: an item of `config.places.siege.itemTier` (3), or a unit picked for your team
  (AC-17). Picking one ends the siege. With no tier 3 item and no unit to offer, the siege goes straight
  back to the map.

*Fight 1: the wall*
- **AC-5**: The wall fight uses your board exactly as placed. Its arena is the option L look, "tower
  over the fight": spec 0097's raised rampart grown to a castle at real scale (a tall wall, two arrow
  turrets at the seam's ends, a keep behind). The enemy half is the wall walk, raised as today, with
  ladders drawn at columns `config.places.siege.ladders` (1, 4 and 6).
- **AC-6**: The wall between row 4 (yours) and row 3 (theirs) can only be crossed by climbing a ladder:
  a straight step from row 4 to row 3 at a ladder column. No other step, diagonal step, knockback,
  pull, slide, swap or catch crosses it, in either direction. Pathfinding knows this, so units walk to a
  ladder. Only leaps cross. A summon appears only on its own team's half.
- **AC-7**: A ladder carries one climber at a time. A climb takes `climbMoveCost` (2) times the unit's
  normal step. Each ladder keeps a `freeAt` tick, set to the climber's `arriveTick` when the climb
  starts. A unit may start a climb on any tick at or after `freeAt`. A climber that dies during the
  climb frees the ladder on that tick. Pathfinding adds `config.places.siege.busyLadderCost` (4) to a
  climb step on a busy ladder, so waiters spread to free ladders. A unit whose climb step is refused
  waits and tries again on its next turn.
- **AC-8**: The landing cell is picked when the climb starts (the engine moves a unit's cell when a
  step starts), so it is reserved for the whole climb. A climber lands on the ladder's top cell. If that cell is taken, it arrives on the
  nearest free cell of the enemy half (shortest Chebyshev distance from the top, then the lower row
  number, then the lower column). If the enemy half is full, the unit does not start the climb and
  waits.
- **AC-9**: The defenders hold the wall: no enemy unit moves from the enemy half to yours (except a
  leap). One wall-aware reach check (`inReach(a, b, range)`) is used by pathing goals, basic attacks,
  target picking, charges and dashes. A pair on opposite sides of the wall counts as in reach only when
  `range` is 2 or more. Reach is the `range` stat. Areas, splashes and lines ignore the wall.
- **AC-10**: Two arrow towers (the enemy's) fire for the whole fight from fixed spots beyond the enemy
  edge. Each tower shoots like a 1-star Foot Archer with the floor's enemy scaling: same damage type,
  armour math, attack rate and arrow look, at a random living unit of yours (seeded). It deals
  `tower.damagePct` of that damage.
- **AC-11**: Your catapult fires for the whole fight from a fixed spot behind your edge. It throws a
  stone like the Trebuchet's basic attack (marked area, delay, splash with the edge falloff) at a random
  living defender. It deals `catapult.damagePct` of that damage and uses your floor scaling (none for
  the player, so base stats).
- **AC-12**: Towers and the catapult are not units. They cannot be targeted, hit, stunned or counted.
  They have no mana, items or traits, they trigger no "on attack" effects from the units they hit,
  they don't count toward the win, and they stop the moment the fight ends. They ignore stun, silence
  and other statuses, and keep firing in overtime. They never pick a stealthed, covered, lifted or
  downed unit. Their damage goes through the normal damage path with a new cause `battery` and no source
  unit: no thorns, reflect, lifesteal or kill credit. It shows in the stats log as battery damage. A kill
  they make counts as a death like any other (summons, rising and other death rules apply). Battery
  timers run at one fixed point in each tick: after unit actions, before statuses tick.

*Fight 2: the courtyard*
- **AC-13**: The courtyard fight puts your team in the middle 4×4 of the board (columns 2 to 5, rows 2
  to 5) and the enemies on the outer ring (rows 0 and 7, columns 0 and 7), spread around all four sides.
  Its arena is a new `siege_courtyard` theme: an inner bailey, flat, walled on all sides.
- **AC-14**: Your units go into the 4×4 by reach. Reach 1 fills the outer 12 cells of the 4×4; reach 2
  or more fills the inner 2×2. A group too big for its cells spills into the other group's cells. Within
  a group, units keep the order they were placed in (front row first, then left to right), filling
  cells in a fixed order (the ring one side at a time like AC-14b, each side from its centre outwards,
  corners last; the inner 2×2 the same way). Placed order sorts by row (lowest first), then column.
  Reach is the unit's own `range` stat, without items (`isRanged`: range over 1), so a unit with a
  minimum range (a Trebuchet) counts by its `range` and goes in the middle. In the courtyard and the
  keep, every unit faces the board's centre at the start.
- **AC-14b**: Enemies on the ring go side by side in turn (top, right, bottom, left), each side from
  its centre outwards. The corners are filled last.

*Fight 3: the keep*
- **AC-15**: The keep fight is a normal two-sided fight in a new `siege_keep` theme (a great hall).
  Your units go by reach: reach 1 to rows 4 and 5, reach 2 or more to rows 6 and 7, keeping their
  placed columns where they can (the nearest free column otherwise, ties to the left). Units are
  handled in placed order. A group too big for its rows spills into the other group's rows.
- **AC-16**: The keep's team is rolled like any enemy team, with the keep's budget. Its most valuable
  unit (`unitValue`; a seeded pick among ties) becomes the lord, and the rest are his guards. He gets a
  lord bonus of `lordBonusPct` extra health and attack damage, wears a gold crown in battle
  (`lord: true` on his setup), and stands in the back row, in the centre (a guard rolled onto that
  cell moves to a free one). The bonus is added to the floor's `scalingBonus` percent (additive).
  `lordBonusPct` and `fightBudget` are tuned with the sim (AC-20).

*The prize unit*
- **AC-17**: The unit card offers a unit from the player pool whose faction is the one you field most
  (ties: the faction of your highest cost unit). Its rarity is one step above what a prisoner gives on
  this floor (`prisonerRarity` + 1, capped at the highest; if that rarity has no unit, the nearest
  rarity that has one). It joins your bench like a freed prisoner. If you field no faction, any faction
  is allowed. If you have no room for a unit (`canJoin` is false), the unit card is replaced by a second
  item card.

*Look, words and tools*
- **AC-18**: Each fight's battle bar reads "Siege: the wall (1 of 3)", "Siege: the courtyard (2 of
  3)", "Siege: the keep (3 of 3)". Towers and the catapult show their shots (an arrow from the tower,
  a stone arcing from the catapult). Neither shows a health bar or can be hovered as a unit. The
  catapult is a torsion catapult turned to face the castle: on each shot its arm whips forward against
  the stop bar and is winched back. The stone in its cup and the stone in the air are the same mesh.
  The catapult's target cells are marked red until the stone lands, like a Trebuchet's. The dialog
  between fights shows the three fights as numbered steps, each name under its number.
- **AC-19**: Old saves and replays still load. A replay with the old `siegeWave` and no `siege` still
  draws the rampart and keeps the old double-time climb rule, so it plays exactly as before. Action
  logs are not saved, so the old `siegeChoose` action is simply gone. The save validator accepts both siege shapes, and it converts the `siege`,
  `prepare` and `battle` phase shapes alike. A run saved partway through an old style siege turns into the new series on load, at the
  fight matching the waves already won (0 won: the wall; 1: the courtyard; 2: the keep). Its fights are
  rolled again from `hashSeed(seed, 'siege', node)`. Gold banked under the old rules is paid out on
  load. Old `terrain` and `layout` are dropped. No siege fight rolls terrain.
- **AC-20**: Balance is measured with the same run seeds every time. `npm run sim` reports each fight's
  win rate (won over tried, at least 1000 tries per fight) and the share of sieges fully won. The
  baseline (the old three waves) and the result are recorded in `docs/PLAN.md`. Each fight's win rate
  ends about 5 points above the matching wave's baseline rate (wall about 86%, courtyard about 80%,
  keep about 79%), so about half of sieges are fully taken. (First tuned to within 3 points of the
  baseline; on 2026-12-09 eased by about 5 points because finishing all three was too hard.) It is
  reached by tuning `fightBudget`, `tower.damagePct`, `catapult.damagePct` and `lordBonusPct`.
  `npm run match-model` is run after, unless its files hold uncommitted edits.
- **AC-21**: The testing area can fight any of the three fights (a "Siege fight" picker next to the
  arena, used by Instant replay; Watch fight still plays a plain practice battle). It uses the teams you
  set up there, moved by the stage's layout, with the configured ladders and batteries at base stats
  (the testing area has no floor), and picking a fight switches the arena to its theme. The arena
  library lists the two new themes. The Places tab's siege asks which fight to start at (the wall, the
  courtyard or the keep): a later fight starts at the dialog before it, as if the ones before were won.
  `npm run check` passes.

## Decision

**Chosen option**: Option 2: three fights with their own rules, written as small engine rules switched
on by a `siege` block on the battle input.

The engine gains a ladder wall, off-board shooters and a lord flag; the run gains a three-fight siege
that is all or nothing, with formation by reach for fights 2 and 3.

## Rationale

See [rationale.md](rationale.md).

## Feature design

**Data model sketch** (save data changes shape; old shapes still load, AC-19):

- `SiegeState` (`src/core/run/types.ts`), replaced:
  - `node: NodeId`
  - `fight: 0 | 1 | 2 | 3`: fights won so far.
  - `fights: readonly [SiegeFight, SiegeFight, SiegeFight]`, rolled on arrival.
  - `lost?: true`.
  - Removed: `wave`, `waves`, `banked`, `layout`, `terrain`. The loader converts them (AC-19).
- `SiegeFight`:
  - `stage: 'wall' | 'courtyard' | 'keep'`
  - `enemy: readonly BattleUnitSetup[]` (cells already set for the stage's layout)
- New phase `{ kind: 'siegePrize', node, gold, cards: readonly SiegePrizeCard[] }`, entered after
  the third win (gold already paid). `SiegePrizeCard` is `{ kind: 'item', id: ItemId }` or
  `{ kind: 'unit', id: UnitId }`. New action `{ type: 'siegePrize', index }`.
- Action `siegeChoose` becomes `{ type: 'siegeNext' }`. The old `choice: 'leave'` is gone.
- `BattleInput.siege?: SiegeRules` (`src/core/battle/types.ts`):
  - `stage: 'wall' | 'courtyard' | 'keep'`
  - `ladders?: readonly number[]` (wall only)
  - `batteries?: readonly Battery[]` (wall only)
  - `BattleInput.siegeWave` stays, optional and read only for old replays (view only, no rule).
- `Battery`: `{ team: Team; unit: UnitId; bonus?: StatMods; damagePct: number; spot: 'leftTower' |
  'rightTower' | 'catapult' }`. The shot's stats, damage type, shape and rate come from `unit`'s def at
  1 star plus `bonus`.
- `BattleUnitSetup.lord?: true`: crown mark, nothing else (the stat bonus is in `bonus`). The
  `unitSpawned` event carries it too, so the view can draw the crown.
- Between fights nothing carries over but wounds: mana, cooldowns, casts, item charges and statuses
  start fresh, as in any battle.
- `config.places.siege` (`src/content/config.ts`, type in `src/core/config/types.ts`):
  - `fightBudget: [0.95, 1.3, 1.15]` (tuned, AC-20)
  - `prizeGold: 30`
  - `itemTier: 3`
  - `climbMoveCost: 2`
  - `busyLadderCost: 4`
  - `ladders: [1, 4, 6]`
  - `tower: { unit: 'foot_archer', damagePct: 150 }`
  - `catapult: { unit: 'trebuchet', damagePct: 60 }`
  - `lordBonusPct: 70`
  - Removed: `waveBudget`, `waveGold`.
- New `ArenaThemeId`s: `siege_courtyard` and `siege_keep`. `siege_rampart` grows to the option L
  castle and moves its ladders to the configured columns.

**State transitions**:
- Map, then siege node, then `prepare` (fight 1, `context: 'siege'`), then `battle`.
- A win on fight 1 or 2 goes to the `siege` dialog. `siegeNext` then goes to `battle` for the next
  fight, built from the board as placed.
- A win on fight 3 pays `prizeGold`, then goes to `siegePrize`. `siegePrize` adds the item or unit,
  then goes back to the map.
- A loss on any fight applies the health loss (no gold, never below 1 health), then goes to the map.

**Interface surface** (functions, not endpoints):

| Function | Change | Inputs | Output |
|---|---|---|---|
| `enterSiege` (`siege.ts`) | rolls three fights. The wall uses `generateEnemies` with budget `fightBudget[0]`. The courtyard uses `fightBudget[1]`, cells moved by `ringPlace`. The keep uses `rollKeep` | run, act, node | `prepare` phase |
| `ringPlace(units)` (new, `src/core/run/siegeLayout.ts`) | spreads enemies over the 28 outer cells: the four sides in turn, side centre first | enemy setups | setups with cells |
| `formation(ctx, stage, units)` (new, same file) | the AC-14 and AC-15 layouts by reach, from placed cells | stage, board units | cells per unit |
| `rollKeep` (new, `siege.ts`) | the lord (AC-16, `lord: true`, bonus plus `lordBonusPct`), then guards by `generateEnemies` with the budget minus the lord's cost | ctx, act, node, rng | setups |
| `siegeInput(ctx, s, siege)` (replaces `nextWaveInput`) | the `BattleInput` for fight `siege.fight`, with `siege: { stage, ladders, batteries }` for the wall | run, siege | input, fielded |
| prepare battle (`run.ts:313`) | sets `siege` rules for the wall instead of `siegeWave` | phase | input |
| `siegeAfter` | win: `fight + 1`. Loss: `lost` | siege, result | siege |
| battle end (`run.ts` around 362 and 905) | win 1 or 2 goes to `siege` phase. Win 3: `gold += prizeGold`, roll the prize, `siegePrize`. Loss: the normal loss path with `healthLoss` | | phase |
| `siegePrize` action (new) | `item`: push to inventory. `unit`: add like a freed prisoner | pick | map phase |
| `rollSiegePrize` (new, `siege.ts`) | the two prize cards: a tier 3 item, and the AC-17 unit (or a second item when the unit can't join) | run, node | cards |
| `Sim.crossesWall(from, to)` (new, `simulate.ts`) | true when the wall stage is on and the pair straddles rows 3 and 4 | cells | bool |
| `Sim.pathStep` | when the wall is on, an edge between rows 3 and 4 exists only from `(c, 4)` up to `(c, 3)` for a ladder column `c`. It is never added for enemy units | unit, goal | step |
| `Sim.moveToward` | the ladder rule: a climb step reserves the ladder until `arriveTick`. A busy ladder makes the step fail (the unit waits). The landing cell follows AC-8. The move lasts `climbMoveCost` times longer and is emitted with `climb: true` | unit | bool |
| knockback, pull (`simulate.ts`) | stop at the wall when `crossesWall` | | |
| target picking and reach checks | a reach 1 unit never picks or hits across the wall (AC-9) | | |
| `Sim.batteries` (new, run after unit actions each tick) | each battery fires on its own timer: the first shot one interval after the start, the interval being 1 over its unit's `attackSpeed`. Arrows hit a random living opposing unit through the normal damage path, with the source marked `battery`. A stone marks the trebuchet's splash area and lands after its delay | input | events |
| `BattleEvent` | new `batteryShot { tick, spot, target, impactTick, cell?, cells? }` (a stone names its centre and marked cells), handled by every switch over events (view, battle log). A climb is worked out from the move (row 4 to row 3 at a ladder column, with `input.siege`), not stored, so old events still render | | |
| `siegeFightOf(phase or input)` (replaces `siegeWaveOf`, `mapLand.ts`) | the stage to draw (prepare: the wall; testing area: the picker) | | stage |
| `fightArena` (`mapLand.ts`) | siege node: theme by stage (`siege_rampart`, `siege_courtyard`, `siege_keep`) | node, stage | theme |
| `siegeCastle` (`siegeCastle.ts`) | option L's castle, ladders at the configured columns, two arrow turrets, a torsion catapult off the player's left flank facing the castle, its arm named so the view can swing it | | group |
| `boulderMesh` (new, `boulder.ts`) | the catapult's stone, light baked into its faces so it looks the same in the lit arena (the cup) and the unlit effects scene (the shot) | | mesh |
| `BattleView3D` | climb animation (to the ladder's foot, up the rungs, over the top), tower arrows, the catapult's swing and stone, the stone's red target cells, crown on a `lord` unit | events | |
| `SiegeScreen.tsx` | the between-fights dialog (one button) and a new `SiegePrizeScreen` (two cards). Both are `MapDialog`s over the map | | |
| `save.ts` | converts the old siege shape (AC-19) | old save | new save |
| `sim.ts`, bot | per-fight win rates, the share of full wins. The bot always goes on. It takes the unit card when the unit's power (`unitPower`) beats its weakest board unit's, else the item | | |
| `siegeTestInput`, `wallRules` (new, `siege.ts`) | a test fight as a siege fight: the stage's formation, the courtyard ring, the wall's ladders and batteries at base stats | input, stage | input |
| `TestingArea.tsx` | the "Siege fight" picker: `siegeTestInput` for Instant replay, and the stage's arena | | |
| `atSiegeFight` (new, `src/tools/practice.ts`), `PlacesTab.tsx` | the Places tab's siege picker: a practice siege started at the wall, the courtyard or the keep | run, fight | run |

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Roll fights | budgets | `config.places.siege.fightBudget[i]` times the floor budget, inside `generateEnemies` |
| Roll fights | randomness | `stream(s, 'enemies')`; on an old save conversion, `hashSeed(s.seed, 'siege', node)` |
| Wall rule on | ladder columns | `config.places.siege.ladders`, copied into `input.siege.ladders` so replays keep them |
| Climb time | multiplier | `config.places.siege.climbMoveCost` |
| Landing cell | nearest free | AC-8 order, from the live grid |
| Tower shots | stats, rate, damage type | `config.places.siege.tower.unit` def at 1 star, plus `scalingBonus(act, localFloor(ctx, act.id, node.floor))` from `enemies.ts` |
| Tower shots | damage share | `tower.damagePct` |
| Catapult shots | stats, shape, delay | `catapult.unit` def (`attackShape`) at 1 star, no bonus |
| Catapult shots | damage share | `catapult.damagePct` |
| Shot targets | which unit | the battle's seeded `Rng`, uniform over living opposing units (the catapult: over defenders) |
| Shooter spots | world position | fixed in `siegeCastle.ts` (left and right towers beyond the enemy corners, catapult behind the player edge centre) |
| Courtyard layout | cells | `ringPlace` and `formation('courtyard')`, from placed cells and the unit's own `range` stat (`isRanged`) |
| Keep layout | cells | `formation('keep')`; the lord at `(3, 0)`, or the nearest free back-row cell |
| Lord | which unit | the keep team's most valuable unit (`unitValue`), a seeded pick among ties |
| Lord | bonus | the floor's `scalingBonus` plus `lordBonusPct` on `maxHp` and `attackDamage` |
| Prize gold | amount | `config.places.siege.prizeGold` |
| Prize item | which | `itemPool(ctx, itemTier)`, seeded `rewards` stream |
| Prize unit | faction, rarity | the faction most fielded on the board (ties: highest cost unit's); `prisonerRarity(ctx, act, floor) + 1`; `playerUnitPool` |
| Loss | health lost | `healthLoss(ctx, s, siege.node, result)` |
| Bar text | stage name, number | `input.siege.stage` |

**Key invariants**:
- `src/core` stays pure and deterministic. Every new rule reads only `BattleInput`, config and the
  seeded `Rng`. The same input gives the same events.
- A battle without `input.siege` plays exactly as before: no wall, no batteries, no formation.
- Batteries never appear in `units`, `stats`, the win check or target lists.
- Exactly one unit is on a ladder at a time, per ladder.
- No enemy unit ever stands in rows 4 to 7 during the wall fight, unless it got there by a leap.

**Security model**: not applicable (single player, local state).

**Critical test scenarios** (in `tests/siege.test.ts` and `tests/siegeBattle.test.ts`):
- The series: win, win, win pays `prizeGold` and opens `siegePrize`. Each pick adds the right thing.
  Verifies **AC-1**, **AC-4**.
- A loss on fight 2 applies `healthLoss` and gives no gold. Verifies **AC-3**.
- A unit at full health starts every fight full, and a unit that fell in fight 1 is back in fight 2.
  Verifies **AC-2**.
- A melee unit at `(0, 4)` walks to the ladder at column 1 and climbs, and the climb takes twice a
  step. Verifies **AC-6**, **AC-7**.
- Two units at one ladder: the second starts its climb on the tick the first arrives, not earlier.
  Verifies **AC-7**.
- The top cell is taken: the climber lands on the AC-8 nearest cell. The half is full: nobody climbs.
  Verifies **AC-8**.
- A knockback across the wall stops at the wall. A defender never steps down. A reach 1 pair across
  the wall never trade blows, and a reach 3 pair do. Verifies **AC-6**, **AC-9**.
- Batteries: towers hit only player units, the catapult only enemies. Nothing targets them, and the
  fight ends when the last defender falls. Damage matches the archer's attack times `damagePct` after
  armour. Verifies **AC-10**, **AC-11**, **AC-12**.
- Courtyard: 7 units (4 reach 1, 3 reach 2) land on the expected cells. 6 reach 2 units spill into
  the ring. Enemies sit on all four sides. Verifies **AC-13**, **AC-14**.
- Keep: formation rows by reach. The lord has `lord: true`, his bonus, and the top star level.
  Verifies **AC-15**, **AC-16**.
- The prize unit's faction and rarity follow AC-17.
- Determinism: each stage's input simulated twice gives the same events. Verifies the invariants.
- Old save: a siege saved with `wave: 1` loads as the courtyard fight. An old replay with
  `siegeWave: 2` renders. Verifies **AC-19**.

## Build plan

No build approach is recorded, so this assumes end to end slices: each one is playable on its own.

1. Measure first: make `npm run sim` report the current per-wave rates and the share of all three won,
   at the run count that gives 300 tries per wave. Record the baseline in `docs/PLAN.md`. Satisfies
   **AC-20**.
2. The series in the run: the new `SiegeState`, three rolled fights (the wall and the keep laid out as
   normal two-sided fights for now; the courtyard enemies on the ring), all or nothing, `prizeGold`,
   the `siegePrize` phase and action, `rollSiegePrize`, `siegeNext`, the save conversion. Tests. Satisfies
   **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-17**, **AC-19**.
3. The engine's wall: `input.siege`, `crossesWall`, ladder-only pathing, the ladder queue, the
   landing rule, no stepping down, the reach 1 rule, and forced moves stopping at the wall. Tests.
   Satisfies **AC-6**, **AC-7**, **AC-8**, **AC-9**.
4. The engine's batteries: tower and catapult timers, shots through the damage path, the
   `batteryShot` event. Tests. Satisfies **AC-10**, **AC-11**, **AC-12**.
5. Formations and the lord: `ringPlace`, `formation`, `rollKeep`, `lord: true`. Tests. Satisfies
   **AC-13**, **AC-14**, **AC-15**, **AC-16**.
6. The view of the wall: option L's giant tower, configured ladders, towers and catapult in
   `siegeCastle.ts`, the climb animation, the shot effects, no hover on shooters. Satisfies **AC-5**,
   **AC-18**.
7. The courtyard and keep themes: `siege_courtyard` and `siege_keep` (tiles, walls, hall, throne,
   `ATMOSPHERE`, `arenaLife`), `fightArena` by stage, the crown mark. Satisfies **AC-13**, **AC-15**,
   **AC-18**.
8. Dialogs and words: the between-fights dialog, `SiegePrizeScreen`, the battle bar text, the
   prepare screen naming the three fights. Satisfies **AC-1**, **AC-4**, **AC-18**.
9. Tools: the testing area's siege fight picker, the arena library entries, the sim's per-fight rates,
   the bot's prize pick. Satisfies **AC-20**, **AC-21**.
10. Balance: run the sim with the same seeds, tune `fightBudget`, `tower.damagePct`,
    `catapult.damagePct` and `lordBonusPct` until each fight sits at its AC-20 target, record before
    and after in `docs/PLAN.md`, then run `npm run match-model`. Satisfies **AC-20**.
11. Gate: `npm run check`, then play a siege in the browser through all three fights and the prize.
    Satisfies **AC-21**.

## Migration plan

**Strategy**: no migration step. The loader converts on read.
**Phases**: a single release. `save.ts` converts an old `SiegeState` (it has `waves`) into the new
one (AC-19). Old replays keep `siegeWave`, which now only picks the picture.
**Rollback**: revert the commits. A save made on the new shape would not load on the old code. That
is accepted (solo project, no live players).
**Risks**: a mid-siege save converts to a freshly rolled fight, so its enemies differ from the ones it
saved with.

## Consequences

**Positive**:
- Each fight asks something different: a chokepoint, a defence on all sides, a boss. A siege now
  plays like one.
- The ladder, battery and lord rules are small, flagged and reusable (a future fortress or ambush
  event can use them).

**Negative / tradeoffs**:
- The courtyard puts your units in rows 2 to 5 and enemies on every side. Abilities written with "the
  enemy is up, we are down" in mind (front and back row picks, knockback direction, facing at spawn)
  may act oddly there. The browser check and the tests on a few row-based abilities are the guard. Any
  ability that breaks is fixed for the courtyard (`facing` from the nearest enemy, not the half).
- All or nothing makes a siege riskier. The bigger prize pays for it, and each fight is a little
  easier than the old wave it replaces, so about half of sieges are fully taken.
- Formation by reach takes placement control away in fights 2 and 3. It is predictable, though, and
  the prepare screen says how it works.
- A siege loses its leave option and its per-wave gold, so `waveGold` and the "banked" display go.

**Neutral**:
- The even match bank is rebuilt after balancing (`npm run match-model`).
- Spec 0097's climb rule (any column, double time) is replaced by the ladder rule. Its look stays and
  grows into option L's castle.

## Changes during the build

Recorded on 2026-12-09, after the build, so this spec matches the code:

- **Option L:** built as "tower over the fight" (the castle at real scale), not a giant siege tower
  beside the wall (AC-5).
- **Losing:** a lost siege fight never takes you below 1 health, like other chosen fights (AC-3).
- **The lord:** the keep team's most valuable unit, not a fresh pick from the enemy pool (AC-16).
- **Courtyard order:** the ring fills one side at a time from each side's centre, corners last, not
  clockwise from the top left (AC-14). Reach counts the unit's own range, without items.
- **Old actions:** `siegeChoose` is gone, not parsed, since action logs are never saved (AC-19).
- **The prize:** a list of cards and an index pick, and the bot judges the unit by `unitPower`.
- **The catapult and stone:** a full torsion catapult with a swinging arm, and one shared stone mesh
  (AC-18).
- **Testing:** the siege fight picker works with Instant replay only, at base stats; the Places tab can
  start a siege at any of its fights (AC-21).
- **Balance:** eased about 5 points a fight on 2026-12-09 (AC-20).

## Follow-up

- [ ] Let the testing area's Watch fight play a siege fight too (today only Instant replay does).
- [ ] If the sim shows the bot losing more sieges than players would, teach `bot.ts` to skip sieges
  when its team's power is low.
- [ ] Decide later whether a fully won siege leaves the castle on the map flying your banner (carried
  over from spec 0097).
- [x] Spec 0097: set its status line to "Partly superseded by 0104" once this ships.
