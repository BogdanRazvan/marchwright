# 0096 Detours: a rough road off the lane, and whatever waits there

**Status**: Accepted (built 2026-12-08)

Asked 2026-12-07: design pick G from the map pathing page (https://claude.ai/artifact/PgVvydTet4JH3nj3C1J4pV),
detours only, no shortcuts. "A detour leads to a random event that can be good or bad for us."

## Behaviour

- **Where.** Each act map gets `config.detours.perAct` detours (2 to 3), rolled after the lanes and the
  excursion sites on their own rng (`detourRng`), so the act's layout, kinds and sites stay as they were.
  A detour hangs off a lane place on a free middle floor `f` (not fixed, not the boss's or a muster's
  floor, and `f + 1` free too) whose only road goes straight on to its lane's next place. It sits on the
  row beside the lane where no road of that floor runs, and two detours are at least 2 floors apart.
- **The road.** The road into a detour is rough: it costs `config.detours.roughHealth` (6) health, as a
  health toll (spec 0059), so it can never take your last health. The road on from the detour leads to
  the same place the lane place leads to.
- **One extra stop.** The detour is on the same floor as the place you left it from (`floor` `f`,
  `type: 'detour'`); it is drawn half a floor ahead, between the two lane places. Taking it adds a stop
  but no floor: the boss is as far as before.
- **Arriving.** You learn what waits only when you get there: one of the detour events in
  `src/content/detours.ts` (about half good, half bad), rolled from the run seed and the place. Its
  outcomes apply at once (gold, health, a random item or unit, a lost item, a board blessing). Health
  lost on a detour never takes you below 1.
- **The dialog.** Over the map, in the fight event look (spec 0095): the "!" seal, "A detour", the
  title, the story, then what you got and what it cost as gain and loss rows, and one "Go on" button
  back to the map.
- **The map.** A detour is a small "?" sign post place; the rough road to it is dashed with its health
  cost, like the other health tolls.
- **The bot** takes a detour only with more than `config.detours.botMinHealth` (60) health.
- **Testing area.** The Places tab lists "Detour" like the other place kinds.

## Data

- `NodeType` gains `'detour'`; a detour's id is `d<floor>:<row>`, never a `floor:col` lane id.
- `ContentDb.detours: Record<string, DetourDef>` (`id`, `title`, `story`, `good`, `outcomes`).
- Phase `{ kind: 'detour', node, detour, result }`: `result` is what changed (gold, health, items won and
  lost, units joined, the board blessing), worked out from the run before and after.
- `config.detours = { perAct: [2, 3], roughHealth: 6, botMinHealth: 60 }`.

## Assumed

- Detours sit only on lane places with a single straight road on, so their roads never cross another.
- No detours inside excursion sites, on branches or on lane forks.
- A detour event is never a fight.

## Verify

- `tests/detours.test.ts`: count and placement on many seeds, the roads in and on, the toll, floors kept
  when marching through, outcomes applied on arrival, the "Go on" back to the map.
- The act map in the browser shows the sign posts and the dashed rough roads; the dialog reads clearly.
