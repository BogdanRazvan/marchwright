# 0071. Map excursions: dead end sites with their own fogged small map

**Date**: 2026-12-06
**Status**: In Progress

## Summary

Each act gets 1 or 2 dead end places, called excursions: a castle, an expedition or a barrow at the
end of a short spur road off a lane. Marching in opens the site's own small map (2 to 4 floors) where
you see only one floor ahead and can send 2 scouts to see further. You can turn back at any time, and
a site costs no act floors: you come back to the lane place you left. The design was picked as
option H ("Fog and scouts") from the design page on 2026-12-06.

## Context

Your request on 2026-12-06: "a few nodes that lead nowhere, and when we get to that node we get to a
smaller map with a few node paths. Think like a castle or a small expedition." Today every road on the
act map (specs 0060, 0068) leads on to the boss. Side branches rejoin their lane, so there is no place
to step off the march into a self contained adventure.

The run is a pure, deterministic state machine (`src/core`, every random roll through the seeded
`Rng`). Where you stand is the last entry of `RunState.path`, and `availableNodes(map, path)` reads the
choices from it. Enemy strength, rewards and recruit odds come from tables keyed by run floor
(`node.floor`), and `config.economy.rarityOdds` has exactly one row per run floor, so any place must
carry a floor inside its act. Saves from an older `RUN_STATE_VERSION` are dropped, not migrated (spec
0059).

The act map is laid out on a claim grid of 7 rows by the act's floors (spec 0060): lanes on rows 1, 3
and 5, branches, crossings and forks on the free cells. A dead end must claim cells like a branch, or
roads will cross.

Balance is checked with numbers (`npm run sim` and the other tools), and the bot in `src/tools/bot.ts`
chooses places, so it must learn to use sites or the sim stops measuring the real game.

## Requirements

**User stories**:
- As a player, I want a few places on the act map that lead nowhere but open a small map of their own,
  so I can take a short side adventure (a castle, an expedition, a barrow) and come back.
- As a player, I want the inside of a site hidden until I get close or send a scout, so it feels like
  exploring somewhere unknown.
- As a player, I want to leave a site whenever I choose, keeping what I found.

**Acceptance criteria**:
- **AC-1**: Each act map has 1 or 2 excursion gates (rolled on their own stream derived from the run seed). A gate is a place of
  the new kind `excursion` at the end of a one road spur from a lane place (or a lane fork's place) on
  floor f to the gate on floor f + 1, on the row beside that lane. No road leaves the gate. The gate's
  cells are claimed on the claim grid; no two roads cross (spec 0060 AC-6 still holds) and every
  existing map test passes. No toll sits on a spur. Gates and sites are rolled on a stream derived from
  the run seed after the act map is built, so every act layout (lanes, branches, forks, kinds) stays
  identical to today's for the same seed; a gate takes only cells the layout left free.
- **AC-2**: A spur leaves a place on a free floor f ≥ 2 (spec 0060 `free`), never a fixed floor place,
  the start or the boss. The gate sits on floor f + 1, and f + 1 + the site's depth stays on or below the
  act's last free floor (so every place inside has a valid floor and `rarityOdds` row). Two gates never
  share a lane. Over 500 seeds every act has 1 or 2 gates, or (when no free cell fits) fewer, and the
  rate of acts with fewer is recorded in the test.
- **AC-3**: Each gate holds one site with a theme (`castle`, `expedition` or `barrow`), a name drawn from
  that theme's list, and a small map of 2 to 4 depths: depths 1 to depth minus 1 hold 1 to 3 places each,
  the last depth is a single lord place. Each place leads to 1 or 2 places one depth in, every place is
  reachable from depth 1 and reaches the lord, and no two roads inside cross. Site places have their own
  ids (`s<gate>.<depth>.<row>`), never equal to an act place id; their `col` is the row inside the site
  and is used for the site drawing only.
- **AC-4**: Places inside a site are only `battle`, `elite`, `event`, `rest` or `treasure`, rolled with
  the theme's weights (castle leans to fights, expedition to events and rests, barrow to treasure and
  elites). The lord is an `elite` fight. Its win always gives an item whose tier is the elite item tier
  for that floor plus `lordTierBonus` (1, in `sites.ts`), capped at the top tier, in place of the elite's
  usual component; the elite's gold is still paid (your call, 2026-12-06). Events inside a site are drawn from the act's event pool minus any event or place that
  makes a promise (camp, bounty, caravan, quest); no place inside a site carries a promise mark, and no
  promise mark on the act map ever targets a site place.
- **AC-5**: A place at depth d inside a site has `floor = gate floor + d`; the enemy, reward and recruit
  odds tables read that floor, so deeper places are harder. Clocks that track the march read the gate's
  floor instead while inside a site: wound healing, a quest unit's return, and promises passed
  (`promisesPassed` is skipped for site places). Recruit rows roll on site fights as usual.
- **AC-6**: Choosing the gate (`chooseNode` on it, an open place) puts you at the site's way in: the
  phase stays `map`, `RunState.site` is set with `gate`, `from` = the place you stood on, an empty site
  path and 0 scouts used, and the gate is added to `RunState.takenGates`. The gate is never pushed onto
  `RunState.path`, and entering it runs no place logic (no toll, heal, quest return or promise check).
  The act floor counter and the run's "Floor n of 44" do not move; inside, the screen shows the site's
  name and current depth beside it.
- **AC-7**: Inside a site, `availableNodes` returns the depth 1 places from the way in, else the `next`
  of the last site place. `chooseNode` on one of them enters it exactly like an act place (same phases,
  rewards, losses). Losing a fight inside costs health as on the act map and you stay in the site.
- **AC-8**: Fog: the way in is depth 0. Standing at depth d, places at depth up to d + 1 + scouts used
  show their kind; deeper places show as `Unscouted` with a `?` seal, but their count, positions and roads
  stay visible. A `scoutSite` action spends one of the 2 scouts and shows one more depth; it is refused
  at 0 scouts or when nothing is left fogged.
- **AC-9**: A `leaveSite` action is allowed at any time inside a site while the phase is `map`. It clears
  `RunState.site`, keeps everything you gained, and you stand on `from` again (still the last entry of
  `path`): your next choices are that place's normal choices minus taken gates. A place's phase that
  ends inside a site (battle, event, rest, treasure) returns to `map` inside the site. Dying inside a site
  ends the run as usual. Starting a new act clears `site` and `takenGates`. Finishing the lord shows "Back to the
  march", which is the same action.
- **AC-10**: A gate in `takenGates` (entered, finished or left midway) shows as taken and can't be chosen
  again; `availableNodes` and the map both filter it. A gate you never took is given up by the normal
  rules (passing its floor lists it as a given up Excursion). Watchtowers never see into a site (the gate
  has no road into it).
- **AC-11**: Pointing at a gate on the act map shows its name, theme, number of floors and the lord's
  prize ("Lord fight: an item one tier better"), with the places inside not listed. The legend dock
  lists the kind as `Excursion` with its count.
- **AC-12**: While inside, the map screen shows the site's small map in the act map's ink style
  (option H): the way in, the places by depth, the fog, a scout button with scouts left, the scout's
  list of open places with what each gives and where it leads, and a "Turn back" button. Every
  clickable place is a button reachable by keyboard; nothing relies on colour alone.
- **AC-13**: The sim bot enters a reachable gate when its health is above half, goes straight to the
  lord, never scouts, and never turns back early. `npm run sim -- --runs 500` before and after is
  recorded in `docs/PLAN.md`; the bot's win rate may rise at most 5 points, else site numbers in
  `sites.ts` are tuned until it does.
- **AC-14**: `RUN_STATE_VERSION` goes up by one; a save with the old version is dropped with the usual
  notice. Save validation checks `site` (gate, from, path ids exist) and `takenGates`. A save taken
  inside a site restores inside the site.

## Options considered

### Option 1: Site places live in `map.nodes`, tagged with their site

Every place inside a site is an ordinary `MapNode` in the act's node record, with `site: { gate, depth }`
and a floor of gate floor plus depth. `RunState.site` records where you are inside.

**Pros**:
- `enterNode`, battles, rewards, events, the phase records and the save all work unchanged, since they
  look places up in `map.nodes` by id.
- Floor based difficulty comes for free.

**Cons**:
- Every reader of `map.nodes` that means "the act map" (layout, rendering, reach, legend counts, the
  gives up rule) must skip site places.

### Option 2: A separate graph per site

Each site keeps its own node record; the run looks places up in the act map or the current site.

**Pros**:
- Act map code never sees site places.

**Cons**:
- Every `s.map.nodes[id]` lookup in the run code (enter, battle reward, events, scouting, phases) must
  learn a second source; much wider change, easy to miss one.

### Option 3: A site as one long place (a chain of phases)

The gate is a single place whose phase walks through several fights and events, like the siege.

**Pros**:
- No new map, no new state.

**Cons**:
- No small map to explore, no fog, no route choice: not what was asked for.

## Decision

**Chosen option**: Option 1: site places live in `map.nodes`, tagged with their site.

You confirmed this data model on 2026-12-06.

## Rationale

The run code reads places by id from `map.nodes` in many places (entering, battle rewards, event
rolls, watchtower scouting, saved phases). Keeping site places there means all of that keeps working,
and the only new reading is "skip site places" in the few act map readers, which a single helper
(`actNodes`) and tests can guard. Option 2 spreads the change across every lookup instead, and option 3
drops the small map that was the point.

Giving each place a real floor (gate floor plus depth) reuses every floor table and makes deeper rooms
harder with no new numbers. The cost is a placement rule: gates only where the deepest place still
lands inside the act's floors (AC-2).

Settled here (calls made without asking you):
- **Path model**: `RunState.path` keeps act steps only; the gate goes in `takenGates`, site steps in
  `site.path`. The floor counter, tolls, gives up, save and the bot keep reading `path` unchanged.
  Runner up: pushing the gate onto `path`; rejected by the cross check because the floor counter, tolls
  and save all read the last path entry.
- **Randomness**: sites roll on a stream derived from the run seed after the act map is built, so act
  maps stay byte identical per seed and the sim before/after compares like with like.
- **Ids**: site places get `s<gate>.<depth>.<row>` ids so they never collide with `nodeId(floor, col)`.
- **Site shape generation**: a small layered layout on its own claim grid (3 rows by depth), roads only
  to the same or a neighbouring row, so nothing crosses; rolled on the site stream with the gates.
  Runner up: copying the lane map generator; far more than a 2 to 4 depth map needs.
- **Site content**: `src/content/sites.ts` (themes, names, kind weights, depth range, gates per act,
  lord item tier bonus); all numbers in data, per `AGENTS.md`.
- **Watchtower scouting** (`RunState.scouted`) keeps working on site places since they are ordinary
  nodes; the fog is a display rule, not a change to what a place holds.

## Feature design

**Data model sketch**:

| Entity | Field | Type | Notes |
|---|---|---|---|
| `NodeType` | `'excursion'` | new member | the gate seal; colour and icon added to `nodeColors` and `nodeIcons` |
| `MapNode` | `site?` | `{ gate: NodeId; depth: number }` | only on places inside a site; depth 1 to 4 |
| `MapGraph` | `sites?` | `Record<NodeId, SiteDef>` | keyed by gate id; absent means no sites |
| `SiteDef` | `theme` | `'castle' \| 'expedition' \| 'barrow'` | required |
| | `name` | `string` | required, from the theme's name list |
| | `first` | `NodeId[]` | depth 1 places, 1 to 3 |
| | `last` | `NodeId` | the lord |
| | `depth` | `number` | 2 to 4 |
| `RunState` | `site` | `{ gate: NodeId; from: NodeId; path: NodeId[]; scouts: number } \| null` | null outside a site; `scouts` counts used, 0 to 2 |
| `RunState` | `takenGates` | `NodeId[]` | gates entered this act; cleared on a new act |

Relationships: one gate to one `SiteDef` (1:1); one `SiteDef` to its places (1:N, through `MapNode.site.gate`).
`shiftMap` (act 2 floors) shifts site places' floors and remaps `site.gate`, the `sites` keys,
`SiteDef.first` and `SiteDef.last`, alongside what it already remaps.

**State transitions**:
- outside → (chooseNode gate) → at the way in → (chooseNode place) → in a place's phase → back to `map`
  inside the site → … → (leaveSite, any time on `map`) → outside, standing on `from`.
- `scoutSite` moves scouts used 0 → 1 → 2 while inside.

**API surface** (pure actions on `applyAction`, plus readers):

| Action / reader | Kind | Key inputs | Key outputs | Allowed when | Key errors |
|---|---|---|---|---|---|
| `chooseNode` (gate) | action | `node: gate id` | `site` set, phase `map` | gate is available | not reachable, gate taken |
| `chooseNode` (inside) | action | `node: site place` | enters the place | in `availableNodes` | not reachable |
| `scoutSite` | new action | none | `site.scouts + 1` | inside, phase `map` | no scouts left, nothing fogged |
| `leaveSite` | new action | none | `site = null` | inside, phase `map` | not in a site |
| `availableNodes(map, path, site)` | reader | run state | choices | always | none |
| `siteFog(map, site)` | new reader | run state | depth up to which kinds show | inside | none |
| `actNodes(map)` | new reader | map | act places only | always | none |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| gate placement | spur floor, row, lane | claim grid layout on the site stream (from the run seed); free floors from `floorRules` |
| site shape | depths, places per depth, roads | `src/content/sites.ts` ranges, rolled on the site stream (from the run seed) |
| site name, theme | name, theme | `sites.ts` lists, rolled on the site stream (from the run seed) |
| place kind | battle, elite, event, rest, treasure | theme weights in `sites.ts`; lord is `elite` |
| place floor | difficulty, rewards, wounds | `gate.floor + depth` (AC-5) |
| lord prize | item | the elite item tier at that floor + `lordTierBonus` from `sites.ts`, capped at the top tier |
| fog depth | which depths show kinds | current depth (0 at the way in) + 1 + `site.scouts` |
| scouts left | 2 − used | `sites.ts` scout count minus `site.scouts` |
| return point | where you stand after leaving | `site.from` |
| gate card | name, theme, floors, prize text | `SiteDef` + a tokenized description in `sites.ts` |
| gate taken | taken mark | the gate id is in `RunState.takenGates` |
| march clocks inside | wounds, quest return | the gate's floor |
| screen floor inside | "Floor n of 44" + site name and depth | act floor from `path` (unchanged) + `SiteDef.name` + depth of the last `site.path` place |
| open place list | name, kind, gain, leads to | the place kind's description tokens; a fogged `next` shows as "Unscouted" |
| legend count | `Excursion` n | count of `excursion` nodes in `actNodes` |

**Key invariants**:
- Every site place has `floor <= act's last free floor`; `rarityOdds` always has a row for it.
- Site place ids never equal an act place id.
- `path` never holds a gate or a site place.
- No road leaves a gate on the act map; no act place has a road into a site place except the gate's
  site record.
- `RunState.site !== null` only while `site.gate` is in `takenGates` and `site.from` is the last `path`
  entry.
- A gate in `takenGates` is never offered again.
- `src/core` stays pure: no new randomness outside the seeded streams.

**Security model**: single player, local save; no access rules. Nothing regulated.

**Configuration required**: none (no env vars). All numbers in `src/content/sites.ts`.

**Critical test scenarios**:
- Happy path: enter a gate, march depth by depth to the lord, win, leave; you stand on `from`, the
  gate shows taken, floor counter unchanged, item one tier up; verifies **AC-6**, **AC-7**, **AC-9**,
  **AC-10**, **AC-4**.
- Fog: at the way in only depth 1 shows kinds; one scout shows depth 2; a third scout is refused;
  verifies **AC-8**.
- Turn back midway: leave after one place; the gate is not offered again; verifies **AC-9**, **AC-10**.
- Generation over 500 seeds: 1 or 2 gates, valid floors, no crossings, every place reachable, fallback
  rate unchanged; verifies **AC-1**, **AC-2**, **AC-3**.
- Save inside a site and load: restored inside; old version dropped; verifies **AC-14**.
- Losing a fight inside: health drops, still inside; verifies **AC-7**.

## Build plan

No build approach is recorded for this project; ordered as thin end to end slices (Tracer Bullet).

1. Types and content: `excursion` kind, `MapNode.site`, `MapGraph.sites`, `RunState.site`, version bump,
   `src/content/sites.ts` with the three themes; satisfies **AC-3**, **AC-4**, **AC-14**.
2. Site generation: place gates on the claim grid and build each site's small map; `shiftMap` and
   `singleEntry` keep sites intact; `actNodes` helper used by layout, reach and gives up; generation
   tests over 500 seeds; satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**.
3. Run actions: `chooseNode` into a gate, inside moves, `scoutSite`, `leaveSite`, `availableNodes`
   with the site, lord prize, taken gates; core tests; satisfies **AC-5** to **AC-10**.
4. Map screen: gate seal and card on the act map, legend entry, and the site view (option H) with fog,
   scouts, choices list and turn back; satisfies **AC-11**, **AC-12**.
5. Bot and balance: bot rule, `npm run sim -- --runs 500` before and after, recorded in `docs/PLAN.md`;
   satisfies **AC-13**.

## Consequences

**Positive**:
- A new kind of choice on the act map: a short side adventure you can take or skip.
- Reuses battles, events and rewards with no new place logic.

**Negative / tradeoffs**:
- Sites are free extra places (no floors spent), so they add power; the sim will likely show a higher
  win rate, and site fights or gate counts may need tuning.
- Act map readers must remember to skip site places; a missed one draws site places on the act map or
  counts them in the legend. `actNodes` and tests guard it.
- Spur cells take room on the claim grid, so some seeds lose a branch or fork to fit a gate.

**Neutral**:
- Old saves are dropped (version bump), as with every map change since spec 0059.

## Follow-up

- [ ] If tuning `sites.ts` can't hold the 5 point limit, decide whether sites need a cost (a gold toll
      on the spur, or floors).
- [ ] Each theme could later get its own drawing (castle plan, barrow descent: options C and F on the
      design page).
