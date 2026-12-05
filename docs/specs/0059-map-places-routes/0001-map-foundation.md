# Step 2: map foundation

## Summary

Make acts 22 floors long, add a muster battle on two floors per act that gives a board slot win
or lose, add toll roads and a ravine crossed by bridges, show in the dock what a pick gives up,
and lay the shared framework the later steps plug into (kind table, place events, battle
contexts, streams, marks). The scaling tables stretch to 22 floors.

## Requirements

- **AC-1.1**: `act1` and `act2` have `floors: 22`. Fixed floors: 1 battle, 7 muster, 10
  treasure, 17 muster, 21 rest, 22 boss. Act 2 starts at run floor 23.
- **AC-1.2**: Every floor indexed table fits the new length: the act tables (`battleBudget`,
  `enemyStatMult`, `evolvedCap`, `threeStarCap`) have 22 entries; `economy.rarityOdds` has 44
  rows; content validation (`src/core/content.ts`) checks both.
- **AC-1.3**: (The collapse into one place is superseded by spec 0060: every lane has its own muster;
  the muster battle and its slot stay.) A muster floor collapses into one place (every road on the floor before leads to
  it, and it leads to every place on the floor after), the way the first battle does today. It
  is a battle (`context: 'muster'`, a normal battle budget). Win or lose, you gain +1 board slot;
  a toast says so.
- **AC-1.4**: "+1 board slot" can be bought twice per run (`run.extraSlotPrices: [6, 10]`).
  After that the button is gone.
- **AC-1.5**: Board size = floor growth (3 to 7, unchanged) + bought + muster, at most 13.
  `maxBoard(ctx)` returns 13 and replaces the `teamSize.max + extraSlotPrices.length` sums in
  `src/core/content.ts` and `src/ui/screens/FactionLibrary.tsx`.
- **AC-1.6**: Enemy teams may field up to `teamSizeAt(floor)` + the muster slots every route has
  by that floor (so up to 9 in act 1 after floor 17, 11 in act 2). Bought slots stay your edge.
- **AC-1.7**: Some roads carry a toll (rules below), drawn as a small coin (gold) or heart
  (health) on the road and shown in the dock with its price. March is disabled with the reason
  when you can't pay, or when a health toll would take your last health.
- **AC-1.8**: From every node at least one toll free road leads on (checked over 500 seeds). Roads
  into a muster place are never tolled.
- **AC-1.9**: (Superseded by spec 0060: the lanes keep routes apart, and the ravine and bridges are
  gone.) Each act has one ravine (rules below): no road links the two halves inside it, and
  the roads into it are drawn as plank bridges. The ravine is a darker band across the parchment.
- **AC-1.10**: Picking a place fades the places in the next 6 floors that you could reach before
  the pick but not after. The dock adds one "Gives up:" line: promise marks first, by name ("your
  quest camp", "your bounty target", "the caravan's shop"), then counts by kind (shop, rest,
  elite, treasure and every new kind; battles and events are not listed). Nothing given up → no
  line.
- **AC-1.11**: The framework from the umbrella spec exists (kind table, place event fields,
  battle context, `startPlaceBattle`, the `places` and `minigames` streams, marks). Kinds whose
  step isn't built have weight 0.
- **AC-1.12**: Spec 0058 is amended: its "nothing else on the map" acceptance allows the marks in
  AC-1.7, AC-1.9 and AC-1.10. All of them stay readable at the 22 floor column width (about 82px)
  in a 1920×1080 screenshot.

## Design

**Map data** (`src/core/map/types.ts`):

- `MapNode.tolls?: Readonly<Record<NodeId, Toll>>`, `Toll = { kind: 'gold'; amount: number } |
{ kind: 'health'; amount: number }`: the price of the road to each child.
- `MapNode.bridges?: readonly NodeId[]`: the children reached over a bridge.
- `MapNode.mark?: { kind: 'camp' | 'bounty' | 'caravan'; from: NodeId }`: a promise mark and the
  place that set it (at most one per node).
- `MapGraph.ravine?: { from: number; to: number }`: the act floors it spans.

**Act data** (`ActDef.map` in `src/core/defs.ts`): `weights` becomes
`kinds: Partial<Record<kind, { weight: number; minFloor: number; maxFloor: number }>>` (values in
the umbrella table); `treasureFloor` becomes `fixedFloors: { 1: 'battle', 7: 'muster', 10:
'treasure', 17: 'muster', 21: 'rest' }`; add `ravine: { length: 4, startFrom: 11, startTo: 13 }`
(so it spans 11 to 16 at most and never touches a fixed floor) and
`tolls: { share: 0.12, gold: [3, 9], health: 10, healthShare: 0 }` (act 2: `healthShare: 0.3`).

**Generation** (`src/core/map/generate.ts`), in this order:

1. Pick the ravine start from the `map` stream. Halves: columns below the middle and above it
   (`mid = (columns − 1) / 2`); on the sideways map these are the top and bottom rows.
2. Walk paths as today, with two rules: inside the ravine no walker stands on `mid` and none
   changes half; on the floor before the ravine at least one walker stands on `mid` and at least
   one walker enters each half. A bridge is a road from `mid` on that floor into a half. If a
   walk breaks this, walk again with the next draw (at most 20 tries; then no ravine this act,
   logged by a test that expects 0 such seeds over 500).
3. Collapse each muster floor to a single node in the middle column (as `singleEntry` does).
4. Pick kinds floor by floor as today, using the fixed floors, each kind's floor range, and the
   existing neighbour bans. Promise kinds (quest, bounty, caravan) are picked like the others.
5. Second pass, bottom up: each promise place looks for a target among the nodes it can reach
   in its window (camp: any node of kind battle, event, shop, rest or encounter 2 to 4 floors
   ahead; bounty: an elite 2 to 6 ahead; caravan: a shop 2 to 5 ahead) without a mark. Found →
   mark it (`map` stream picks among several). Not found → the place becomes a battle.
6. Tolls: each road into a shop, treasure, prisoner, watchtower, caravan or bounty place becomes a
   toll with chance `share`, unless it is its parent's last toll free road. Gold price =
   `round(gold[0] + (gold[1] − gold[0]) × (floor − 1) / (floors − 2))`. With chance
   `healthShare` the toll is `health` instead, and only onto treasure, prisoner or watchtower.
   Rests and muster places are never behind a toll.

**Scaling tables**: a one time script stretches each 15 entry act table to 22 by linear
interpolation (entry `i` of 22 reads position `i × 14 / 21` of the old table), rounding caps
down; `economy.rarityOdds` stretches the same way per act (rows 1 to 15 → 1 to 22, rows 16 to 30
→ 23 to 44). `recruit.winGold.everyFloors` goes from 10 to 14; `teamSize.everyFloors` stays 3.
Then sim tuning.

**Run state** (`src/core/run/types.ts`): `extraSlots` → `boughtSlots`; add `musterSlots`.
`teamSize` in `src/core/run/roster.ts` adds both; `maxBoard(ctx)` = `teamSize.max` +
`extraSlotPrices.length` + muster floors per act × acts. Version bump.

**Gives up** (`src/core/map/reach.ts`, new, pure): `reachable(map, from, horizon)`;
`givesUp(map, from, pick, horizon = 6)` = reachable from `from` minus reachable from `pick` minus
`pick`, within the next `horizon` floors, returned as marks lost and counts by kind. `from` is the
current node, or all start nodes when the path is empty (act 2's start).

**Muster**: `chooseNode` on a muster place opens the prepare screen; `finishBattle` with
`context: 'muster'` adds 1 to `musterSlots` either way, then applies the normal win or loss.

**UI**: `MapScreen.tsx` draws the ravine band, plank bridges, toll marks, promise marks (tent,
seal, cart, drawn in step 3 and 4) and faded closures; the dock shows tolls and the gives up line.
`nodeLabel` / `nodeBlurb` get muster: "Muster: a battle; win or lose, +1 board slot."

**Bot** (`src/tools/bot.ts`): `NODE_PREF` gains every new kind (weight 0 until its step); pays a
gold toll when gold after ≥ 6; never takes a health toll under 40 health; at a fork prefers the
road that gives up the fewest shops and rests.

## Value sourcing

| Action     | Value                       | Source                                                       |
| ---------- | --------------------------- | ------------------------------------------------------------ |
| map gen    | fixed floors, ravine, tolls | `ActDef.map.fixedFloors`, `.ravine`, `.tolls` + `map` stream |
| map gen    | promise marks               | second pass over `reach.ts` windows + `map` stream           |
| chooseNode | toll price                  | `MapNode.tolls[child]`                                       |
| muster     | +1 slot                     | `RunState.musterSlots`                                       |
| prepare    | board size                  | `teamSizeAt(floor) + boughtSlots + musterSlots`              |
| enemies    | team size cap               | `teamSizeAt(floor)` + muster floors passed in the act(s)     |
| dock       | gives up line               | `givesUp(map, from, pick, 6)`                                |

## Build plan

1. [x] Kind table, fixed floors, muster collapse, ravine walk, second pass marks, tolls, `reach.ts`;
   map tests (ravine never crossed and always has a bridge, a toll free road from every node,
   muster single and reachable from all, fixed floors, the 60% share, marks unique), satisfies
   **AC-1.1**, **AC-1.3**, **AC-1.8**, **AC-1.9**, **AC-1.11**
2. [x] Stretch script and the 22 entry tables, rarity odds, content validation, satisfies **AC-1.2**
3. [x] Slots: `boughtSlots`, `musterSlots`, `maxBoard`, enemy cap, satisfies **AC-1.3** to **AC-1.6**
4. [x] Tolls in `chooseNode`, satisfies **AC-1.7**
5. [x] Place event fields, battle context, `startPlaceBattle`, streams (no kind uses them yet),
   satisfies **AC-1.11**
6. [ ] Map screen marks, fades, gives up line, toast; amend spec 0058, satisfies **AC-1.7**,
   **AC-1.9**, **AC-1.10**, **AC-1.12**
7. [x] Bot, sim (this becomes the new baseline), `docs/PLAN.md`, `npm run check`, commit, satisfies
   **AC-1.2**, **AC-1.5**

## Critical test scenarios

- 500 seeds: no road crosses halves inside the ravine, at least one bridge, every node has a toll
  free road on, verifies **AC-1.8**, **AC-1.9**
- Full bot run: board size never exceeds 13; both muster battles fought each act, verifies
  **AC-1.3**, **AC-1.5**
- A lost muster battle still adds the slot, verifies **AC-1.3**
- `chooseNode` over a 10 health toll with 10 health left fails with a reason, verifies **AC-1.7**
- `givesUp` from a fork lists a camp mark on the other branch first, verifies **AC-1.10**
