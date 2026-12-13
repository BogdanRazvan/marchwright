# 0059. Map places and routes that cost something

**Date**: 2026-12-04
**Status**: Accepted (built 2026-12-04, all six steps)

## Summary

Each act becomes a longer map (22 floors instead of 15) with eight new kinds of place: quest,
prisoner, encounter, bounty, siege, caravan, watchtower and minigame (11 games), plus a muster
battle that gives a board slot on every route. Roads can cost something: toll roads, and a
ravine that commits you to one side, and the dock shows what each pick gives up. Lives become a
pool of 100 health, and a lost fight costs more the more enemy stars are left standing. Battles
and events still fill most places, because this stays a battle game.

## Structure

Built in this order, one child spec per step. Each step is played, checked with `npm run sim`
and committed on its own.

1. [0006-health.md](0006-health.md) (built first): 100 health instead of 3 lives; a loss costs a
   floor base plus the enemy stars left standing.
2. [0001-map-foundation.md](0001-map-foundation.md): 22 floor acts, muster battles and the new
   board slot rules, toll roads, the ravine and its bridges, "gives up" in the dock, the shared
   framework (place events, battle contexts, streams), and the stretched scaling tables.
3. [0002-quest-prisoner-encounter.md](0002-quest-prisoner-encounter.md): quests with return
   camps, prisoners (fight, pay or pass by faction), encounters (duel, bribe, fight, join, trade).
4. [0003-bounty-siege-caravan-watchtower.md](0003-bounty-siege-caravan-watchtower.md): bounties,
   3 wave sieges, the caravan cart, the watchtower preview.
5. [0004-warband-minigames.md](0004-warband-minigames.md): wager pit, puzzle board, gauntlet and
   tavern brawl, on the real board with the battle engine.
6. [0005-panel-minigames.md](0005-panel-minigames.md): archery range, bones, memory of the
   fallen, shell game, arrow storm, catapult and rope bridge, as 2D parchment panels.

## Requirements

**User stories**:

- As a player, I want places beyond fights, shops and text events, so that each act has
  moments I plan around.
- As a player, I want choosing a road to mean giving something up, and to see what I give up
  before I march.
- As a player, I want board slots I can count on, so a route I like never costs me my board.
- As a player, I want a close loss to hurt less than a rout, over a long run.

**Acceptance criteria** (each child spec adds its own, numbered by its file):

- **AC-1**: A new run's act has 22 floors (boss on 22). The whole act fits the map screen at
  1920×1080 with no scrolling, and the spec 0058 look holds: icons, no names, the dock. The only
  new marks are those listed in 0001 (tolls, bridges, the ravine band, promise marks, faded
  closures).
- **AC-2**: Battles, elites and events together make at least 60% of the places on floors
  without a fixed kind, measured over 200 seeds in a test.
- **AC-3**: Every new place kind has its own icon and dock text (`nodeLabel`, `nodeBlurb` in
  `src/ui/format.ts`) saying what it does before you march.
- **AC-4**: Picking a place fades the places within the next 6 floors that you could reach
  before the pick but not after, and the dock lists what the pick gives up (see 0001).
- **AC-5**: Every route passes 1 muster battle per muster floor, 2 per act, 4 per run. Each gives
  +1 board slot, win or lose. Two more slots can be bought. A run reaches at most 13 board slots
  (7 from floors + 2 bought + 4 muster).
- **AC-6**: Every place's rules live in `src/core` (pure, seeded); every tunable number is data
  in `src/content`.
- **AC-7**: The bot (`src/tools/bot.ts`) plays every new place, and `npm run sim -- --runs 500`
  finishes. The win rates before and after each step go in `docs/PLAN.md`; the number after
  step 2 (0001) is the new baseline the later steps compare to.
- **AC-8**: A save from an older run version is dropped with a one time notice on the title
  screen. It does not crash and is not loaded.
- **AC-9**: `npm run check` passes after each step, apart from failures already on the branch.

## Decision

**Chosen option**: Option 2: a place framework with longer acts (see `rationale.md`).

Grow each act to 22 floors. Places that are "choose an option, get an outcome" (quest,
prisoner, encounter, bounty, caravan, watchtower) are built on the event system with new
outcome kinds and offers rolled on arrival. Only places with real running state (siege,
minigames) get their own phase. Fights started by a place carry a context that decides their
reward and their loss cost.

## Design (shared by every step)

**Place kinds** (`NodeType` in `src/core/defs.ts` grows): `quest`, `prisoner`, `encounter`,
`bounty`, `siege`, `caravan`, `watchtower`, `minigame`, `muster`. The existing kinds stay.

**What is known before you march** (the map shows everything): the place's kind, by its icon,
and any promise mark on it. What it holds shows on arrival, unless a watchtower revealed it.

**Kind table** (`ActDef.map.kinds`, replacing `weights`; act 2 may shift numbers):

| Kind       | Weight | Floors  | Needs                               |
| ---------- | ------ | ------- | ----------------------------------- |
| battle     | 46     | 2 to 20 |                                     |
| event      | 14     | 2 to 20 |                                     |
| elite      | 9      | 5 to 20 |                                     |
| minigame   | 12     | 3 to 20 |                                     |
| shop       | 8      | 2 to 20 | not after a shop                    |
| rest       | 5      | 5 to 19 | not after a rest                    |
| encounter  | 4      | 3 to 20 |                                     |
| quest      | 3      | 3 to 17 | a camp 2 to 4 floors ahead (0002)   |
| prisoner   | 3      | 4 to 20 |                                     |
| bounty     | 2      | 4 to 18 | an elite 2 to 6 floors ahead (0003) |
| caravan    | 2      | 3 to 18 | a shop 2 to 5 floors ahead (0003)   |
| watchtower | 2      | 4 to 18 |                                     |
| siege      | 2      | 8 to 20 |                                     |

Battles, events and elites are 69 of 112 (62%). Minigames come to about 3 to 4 per run.

Fixed floors per act: 1 battle, 7 muster, 10 treasure, 17 muster, 21 rest, 22 boss.

**Place events**: `EventDef` gains `place?: NodeType` and `roll?: RollSpec` (what to roll on
arrival: quests, a prisoner, a band, contracts). Rolled values are stored in the `event` phase
(`rolled`), so a save mid place reloads the same offer. New outcome kinds: `fight` (starts a
battle with a context), `recruit` (a given unit joins), `sendAway`, `markTarget`, `takeCart`,
`scout`, `health` (replaces `lives`). Choice requirements gain `factionOnBoard`,
`classOnBoard`, `units`, `starUnits`, `gold` (needs) versus `pay` (spends).

**Battle context**: `prepare` and `battle` phases gain `context?: BattleContext`, one of
`prisoner`, `encounter`, `duel`, `bounty`, `siege`, `wager`, `puzzle`, `gauntlet`, `brawl`,
`muster`. `battleReward` (`src/core/run/run.ts`) pays by context (each child spec names the
payout). `finishBattle` returns to the place by context. A fight a place offers as a choice is
**chosen**: losing it costs health by the rule in 0006 but never below 1 health. A fight with no
player board (wager) or a single unit (duel, brawl, gauntlet) builds its `BattleInput` in a new
`startPlaceBattle`, skipping the prepare screen.

**Randomness**: two new seeded streams, `places` (offers, prisoners, bands, quests) and
`minigames`. Fights a place starts still draw enemies from `enemies`, so they shift later fights;
the same seed and the same choices still give the same run.

**Saves**: each step that changes `RunState` raises `RUN_STATE_VERSION`. Any save below the
current version is dropped (the game is in development); `loadRun` returns
`{ ok: false, reason: 'outdated' }`, the save key is cleared, and the title screen shows the
notice once.

**Value sourcing** (shared values; each child spec lists its own):

| Action           | Value                                 | Source                                                                  |
| ---------------- | ------------------------------------- | ----------------------------------------------------------------------- |
| map generation   | kind per node, marks, tolls, ravine   | `ActDef.map` (kinds, fixed floors, tolls, ravine) + `map` stream        |
| dock "gives up"  | places and marks lost by a pick       | `givesUp(map, from, pick, horizon)` in `src/core/map/reach.ts`          |
| any place reward | gold, items, units, slots             | `config.places.<kind>` in `src/content/config.ts` and the content files |
| fight loss       | health lost                           | the rule in 0006 (`config.run.loss`)                                    |
| floor scaling    | budgets, caps, odds for 22 floor acts | the act tables and `economy.rarityOdds`, stretched as in 0001           |
| max board        | 13                                    | `maxBoard(ctx)` (new, `src/core/run/roster.ts`)                         |

**Key invariants**:

- From every node at least one toll free road leads on to the boss.
- A price you choose (a toll, a ransom, a bribe, an event cost) never takes your last health;
  a chosen fight never takes you below 1 health.
- A unit away on a quest is never on the board, never merged, never sold.
- A node carries at most one promise mark (camp, bounty target, caravan shop).
- Same seed and same choices give the same run.

## Build plan

Each child spec carries the detailed tasks. The order:

1. Health (`0006-health.md`), satisfies **AC-6**, **AC-7**, **AC-8**
2. Map foundation (`0001-map-foundation.md`), satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**,
   **AC-6**, **AC-8**
3. Quest, prisoner, encounter, satisfies **AC-3**, **AC-6**, **AC-7**
4. Bounty, siege, caravan, watchtower, satisfies **AC-3**, **AC-6**, **AC-7**
5. The warband minigames, satisfies **AC-3**, **AC-6**, **AC-7**
6. The panel minigames, satisfies **AC-3**, **AC-6**, **AC-7**
7. Every step: sim before and after, `docs/PLAN.md`, `npm run check`, commit, satisfies
   **AC-7**, **AC-9**

## Consequences

**Positive**:

- Routes become real decisions: promises, tolls and the ravine trade one thing for another,
  and the dock says what.
- Board slots stop being a gold sink and become a sure step every route takes.
- New places are mostly content: a new quest or band is a data entry.
- Health makes long runs fairer: a close loss costs little, a rout costs a lot.

**Negative / tradeoffs**:

- Runs get about 45% longer (44 places over two acts instead of 30).
- Eleven minigames is a lot of UI. Steps 5 and 6 are most of the work.
- The bot can't play dexterity games; it uses a modelled score, so sim numbers for those are an
  estimate. The per visit reward cap (0005) keeps them from becoming a gold engine.
- Balance moves a lot at once (health, longer acts, slot rules, rewards). Expect several sim
  passes in steps 1 and 2; the old win rates stop being comparable after step 2.

**Neutral**:

- Old saves are dropped (your call: the game is in development).
- Spec 0058's "nothing else on the map" acceptance is amended by AC-1.
- Many tests change with the floor count, kinds and health (`map`, `run`, `save`, `acts`,
  `events`, and the save fixture `tests/fixtures/save-before-character-files.json`).

## Migration plan

**Strategy**: no migration; saves below the current version are dropped (AC-8).
**Rollback**: revert the step's commit; each step is one commit on the branch.
**Risks**: a half built step leaves kinds with no UI. Each step only gives weight to the kinds
it fully builds; the rest stay at weight 0 and never appear.

## Follow-up

- [ ] Act 2's mix: after step 4, decide whether act 2 shifts weight toward sieges and bounties.
- [ ] Map events ("we will update map events as well"): the existing text events are kept; revisit
      them once encounters ship.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
