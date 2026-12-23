# 0105. The Fighting Pit replaces the shop

**Date**: 2026-12-09
**Status**: Accepted (built 2026-12-09)

## Summary

The shop sold units and components for gold, which is what the Inn (spec 0099) already does, so the two
places felt the same. The shop is removed and a Fighting Pit takes its place on the map. At the pit you
either join in: you and a computer opponent take turns drafting fighters and items from one table, then
your two drafted teams fight, and you bet 3, 6 or 9 gold on it (double or nothing). Or you wager:
the old wager minigame (bet on one of two computer teams) now lives here. The caravan place goes away
with the shop.

## Context

The shop (`config.shop`: 4 units, 2 components at 5 gold, reroll for 1) and the Inn (2 units, 2
components, 1 tier 2 item, meals, a board slot) both answer one question: what do I buy with my gold.
You asked for a place that is still a kind of market but plays differently. A design round of 20 shop
ideas was published; you chose to replace the shop outright with a betting arena.

The word "arena" already means the battlefield every fight is drawn on (`src/render3d/arena.ts`,
`ArenaLibrary`, map arenas), so the new place needs another name. A wager minigame already exists
(spec 0059 step 5, `src/core/minigames/wager.ts`): two computer teams fight and you back one with 5, 10
or 15 gold. Two separate betting places would feel the same.

The shop also anchors other systems: the caravan place (spec 0059 step 4) carries a cart to a shop for
half prices and a free item; the trade road and breather lanes (`src/content/lanes.ts`) list shops; map
generation bans a shop or rest after a calm branch; the bot buys at shops in `npm run sim`. Removing the
shop removes a gold sink and a unit source, so the run's economy shifts and must be measured.

## Requirements

**User stories**:
- As a player, I want a map place that is a gamble of skill rather than a purchase, so that the shop
  and the Inn stop feeling the same.
- As a player, I want to draft against an opponent I can outthink about half the time, so that the bet
  is a real decision.

**Acceptance criteria**:
- **AC-1**: The node kind `shop` becomes `pit`, shown as "Fighting Pit", with the shop's weight (8) and
  floors (2 to 20). It is not calm: in `src/core/map/generate.ts` every rule that treats `shop` or `rest`
  as the calm pair (the fork bans and the calm branch opener) now names `rest` alone, and a calm branch
  opens with a rest. Map icon, colour, legend label, scout line and chips change to the pit.
- **AC-2**: Entering a pit shows two choices: "Join in the fun" and "Wager", each with a short line saying
  what it does. Join needs at least the smallest bet (3 gold); under that it is disabled and says why.
  Leaving is allowed until the bet is placed. A save made during the draft resumes it.
- **AC-3**: Wager runs today's wager game (two computer teams, bets 5, 10 or 15), with
  one change (since 2026-12-23 the bands are evened out by trial fights and a win pays double on either): the band you back always fights on your (blue) half, mirrored there if needed. `wager` is
  no longer rolled by the minigame place (`MINIGAMES` drops it).
- **AC-4**: Join rolls the table once on entry: an even number of fighters from 6 to 16 and an even
  number of items from 2 to 8, each count seeded random per visit. No fighter appears more than twice on
  the table, so no side can draft three alike and star one up. It also flips a seeded coin for who picks
  first, shown before the bet.
- **AC-5**: Pit fighters are about equal: all have the same stars, set by the act floor (`localFloor`,
  `config.places.pit`), and at most two rarities, always neighbours (common and rare, rare and unique,
  or unique and legendary), the pair rolled per visit with weights by act floor (`pit.pairWeights`):
  early floors lean to common and rare, later ones to the higher pairs, and any pair can come up anywhere.
  A common and a unique never share a table (changed 2026-12-09, was a cost band by floor). A 1 star fighter is a base
  unit; a 2 star fighter is one of its base's two evolutions, picked at random on the roll. Items on one
  table are all one tier: components on early act floors and tier 2 items from a set act floor on.
- **AC-6**: The bet is 3, 6 or 9 gold, chosen after the coin flip and before the first pick. There is no
  watching: every join stakes gold (a 0 bet is refused). Once a bet is placed it is locked: no leaving.
- **AC-7**: Picks go in snake order from one mixed table (2026-12-11: one for the first side, then two each, so
  going first gives no edge): on your turn you take any fighter or any item, unless
  you already hold half the fighters (then only items) or half the items (then only fighters). Same rule
  for the opponent. Drafting ends when both sides hold half of each.
- **AC-8**: The opponent picks by power with a counter term and seeded noise. Tuned so the greedy
  drafting bot of `npm run pit` wins 45 to 55% of 500 pits, measured separately when you pick first and
  when they pick first, and per star level (1 star and 2 star tables).
- **AC-9**: After the draft you place your fighters on your half of an open board (no terrain, up to 8
  per side; your run's board size limit does not apply) and hand out your items, at most
  `items.itemSlots` (3) per fighter. Items never combine in the pit: each fights as drafted, and the
  opponent does not value recipe pairs. Both sides' synergies show under their halves. The
  opponent's fighters are auto placed (`autoPlace(..., 'enemy')`) and its items go to its strongest
  fighters, under the same cap. Then the fight plays out as a normal battle view.
- **AC-10**: Win pays back double the bet; a loss loses it; a draw (both teams down, or both standing at
  the time limit) refunds it. Run health, loss streak gold, wounds and
  the warband are untouched; drafted fighters and items exist only for that fight.
- **AC-11**: The shop is gone: no shop screen, no reroll, no `shopBuy` / `shopReroll` actions, no
  `rollShop`, no `config.shop` (the Inn's component price moves into `config.places.inn`; `ShopOffer`
  is renamed `Offer`, the Inn uses it). A grep of `shop`, `caravan` and `cart` over `src` and `tests`
  finds no leftover (the `smugglers_cart` event excepted).
- **AC-11b**: Without the shop, the bot's act 1 win rate in `sim` stays within 5 points of today's. If it
  drops more, the Inn's stock or the recruit points are raised until it does, and the change is logged.
- **AC-12**: The caravan place is gone: the `cart` node kind, the `caravan` mark, `RunState.caravan`,
  its event and top bar chip, and `caravanPrices` / `caravanGift`.
- **AC-13**: The testing area's places tab (spec 0089) offers the pit. The bot visits pits in `sim`
  (joins with a 6 gold bet when it can, else the smallest bet, and walks on under that; drafts greedily
  by power, places with `autoPlace`,
  gives items to its strongest fighters). The places tab can force the table counts and the act floor.
  Saves from before this change are dropped (save version 17). `sim` before and after is logged in
  `docs/PLAN.md`; `npm run pit` is in `package.json`, the README and AGENTS.md; `npm run check` passes.
- **AC-14**: The pit screen follows the option you pick from a design suggestions round (run before the
  UI is built); every button says why when it can't be used.

## Options considered

### Option 1: Keep the shop, add hold and sell back

Today's stall plus pinned offers and a sell back row (design option A).

**Pros**:
- Least work, nothing to rebalance.

**Cons**:
- Still a buy screen; the overlap with the Inn stays.

### Option 2: Fighting Pit with draft and bet (chosen)

Replace the shop with a draft against a computer opponent, settled by a fight, with a bet;
fold the wager minigame into it.

**Pros**:
- A clearly different place: skill (drafting, placement) instead of shopping.
- Reuses the battle engine, the board editor and the wager code.

**Cons**:
- Removes a unit and component source and a gold sink; the economy needs a sim pass.
- The opponent AI needs tuning to the 50% target.

### Option 3: Pit beside the shop

Add the pit as a new place and keep the shop.

**Pros**:
- No economy shift.

**Cons**:
- Does not fix the Inn overlap, and adds one more place to an already busy map.

## Decision

**Chosen option**: Option 2: Fighting Pit with draft and bet.

The `shop` node becomes `pit`; joining drafts two equal sides from one mixed table, you place yours, they
fight, and a 3, 6 or 9 gold bet pays double or nothing; the wager game moves here; the caravan is removed.

**Implementation skills**: none.

## Rationale

You chose to remove the shop rather than refine it, and the forces back that: the shop and the Inn
compete for the same gold with the same verb. The pit gives gold a new use (staking it on your own
drafting) and draws on systems that already exist, the battle simulation, `autoPlace`, the board editor,
and the wager fight wrapper (`fightOut`, `toBattle`, `noWinner` in `src/core/minigames`), so most of the
risk is in the draft rules and the AI, not in new engines.

Folding the wager game into the pit (your call) keeps one home for betting on the map. Keeping both
betting games under one roof also explains why the wager game stops showing up at minigame places.

The cost is economic: no shop means fewer units, components and rerolls across a run. The Inn, recruit
offers and hoards still supply units and items; `sim` before and after tells whether the bot's win rate
moved enough to retune recruit points or Inn stock. That check is part of the build, not a follow up.

## Feature design

**Data model sketch** (run state, `src/core/run/types.ts`). The pit is a new minigame kind, so it reuses
`MinigamePhase`, `battle.minigame`, `toBattle`, `settleMinigame`, the minigame screen and the save checks:

```ts
type MinigameKind = ... | 'pit';                               // 'wager' stays a kind, rolled only by the pit
type PitFighter = { def: UnitId };                              // a base unit, or an evolution for 2 stars
type PitSide = { fighters: number[]; items: number[] };         // indexes into the table
type PitSetup = {
  game: 'pit';
  table: { fighters: PitFighter[]; items: ItemId[] };           // 6..16 even, 2..8 even
  first: 'you' | 'them';                                         // seeded coin flip
  bet: 3 | 6 | 9 | null;                                          // null = not chosen
  picks: { you: PitSide; them: PitSide };
  turn: 'you' | 'them';
};
// MinigameSetup gains PitSetup. Entering a pit node sets a pit choose phase
// { kind: 'pit', node } (two buttons); Join makes MinigamePhase with PitSetup, Wager makes
// MinigamePhase with rollWager's setup. Both then run the existing minigame flow.
```

The table and coin come from a new `pit` stream (added, so other streams' rolls stay as they are). The
opponent's noise for pick n comes from `hashSeed(seed, 'pit', node, n)`, so a reload mid draft picks the
same. No new run wide state. Removed: `ShopPhase`, `RunState.caravan`, the `cart` place roll. The battle
context `'pit'` joins `BattleContext` and `MINIGAME_CONTEXTS`.

**Config** (`src/content/config.ts`, `places.pit`), starting values to tune with `npm run pit` and `sim`:

```ts
pit: {
  fighters: [6, 8, 10, 12, 14, 16],
  items: [2, 4, 6, 8],
  bets: [3, 6, 9],
  payMult: 2,                                                    // stake taken at the bet; 2x back on a win
  stars: [{ from: 1, stars: 1 }, { from: 10, stars: 2 }],        // by act floor (localFloor)
  rarityPairs: [[1, 2], [2, 3], [3, 4]], // one rolled per visit, weighted:
  pairWeights: [{ from: 1, weights: [6, 3, 1] }, { from: 6, weights: [3, 4, 3] }, { from: 11, weights: [2, 4, 4] }],
  itemTier: [{ from: 1, tier: 1 }, { from: 8, tier: 2 }],
  ai: { counterWeight: 0.3, noise: 0.15 },
}
```

**State transitions**: pit choose → Wager (today's wager minigame) or Join (at least 3 gold) → bet (3, 6, 9) → picks
alternate until both sides are full → placement → battle → `finishBattle` settles through
`settleMinigame` (payout as the battle reward's gold) → map. Leave is allowed in choose, and in Join until
the bet is placed.

**Actions** (`src/core/run/run.ts`):

| Action | Inputs | Effect | Errors (`fail`) |
|---|---|---|---|
| `pitMode` | `mode: 'join' \| 'wager'` | builds the `MinigamePhase` (PitSetup or `rollWager`) | not in pit choose; join under the smallest bet |
| `pitBet` | `bet: 3 \| 6 \| 9` | sets bet, takes the stake; if `first` is them, the opponent picks | bet set; not in `pit.bets`; not enough gold |
| `pitPick` | `kind: 'fighter' \| 'item'`, `index` | your pick, then the opponent's reply if any remain | bet not set; not your turn; taken; your half of that kind full |
| minigame play (pit) | `cells` (one per drafted fighter, your half, no repeats), `items` (fighter index → item indexes, at most 3 each, each item once) | keeps items as drafted (no combining), auto places and equips the opponent, `fightOut` on open ground, `toBattle` with no fielded units | draft unfinished; bad or repeated cell; over the cap; item twice or missing |
| wager play | existing minigame action | unchanged (`playWager`) | unchanged |

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| roll | fighter and item counts | `pit` stream pick from `pit.fighters`, `pit.items` |
| roll | fighters' stars and rarity pair | `localFloor` against `pit.stars`; a seeded weighted pick from `pit.rarityPairs`, weights from `pit.pairWeights` by act floor |
| roll | fighter pool | `playerUnitPool` base units in the band; for 2 stars one of the base's two evolutions from the `pit` stream |
| roll | items | `itemPool(tier)`, tier from `pit.itemTier` by act floor |
| roll | who picks first | `pit` stream coin |
| `pitBet` | allowed bets | `pit.bets` only; under `min(pit.bets)` gold you cannot join |
| opponent pick | score | `unitPower` of the candidate plus `ai.counterWeight` × the drop in your side's `teamPower` it denies, times (1 ± `ai.noise`) from the per pick hash; an item scored on its best holder under the cap |
| play | opponent placement and items | `autoPlace(ctx, defs, 'enemy')`; items to its fighters by `unitPower`, at most `items.itemSlots` each |
| play | fight setup | each fighter a `BattleUnitSetup` `{def, items, cell}`; no `OwnedUnit`, no wounds read or written |
| settle | payout | `bet × payMult` on a win, 0 on a loss, `bet` on `noWinner`, as `BattleReward.gold` |
| screen | "why disabled" lines | the same checks the actions `fail` on, one line each |

**Key invariants**:
- Each side ends with exactly `fighters / 2` fighters and `items / 2` items.
- Gold changes only by the bet and the payout; health, loss streak, warband and items never change.
- The table is rolled once per visit; no reroll.

**Security model**: single player, local; no change.

**Critical test scenarios**:
- Happy path: enter, join, bet 6, draft to the end, place, win; gold rises by 6. Verifies **AC-4, AC-6, AC-7, AC-9, AC-10**
- Draft rule: holding half the fighters, `pitPick` of a fighter fails with a reason. Verifies **AC-7**
- Lock: after `pitBet`, `leaveNode` fails. Verifies **AC-6**
- Under 3 gold: only bet 0 is accepted. Verifies **AC-6**
- Draw refunds the bet. Verifies **AC-10**
- Wager mode plays the old flow; the minigame place never rolls `wager`. Verifies **AC-3**
- Table sizes are even and in range over many seeds; fighters share stars and span two neighbouring rarities at most. Verifies **AC-4, AC-5**
- AI balance: `npm run pit` reports 45 to 55% for the decent bot. Verifies **AC-8**
- No `shop` or `cart` nodes on generated maps; old saves dropped. Verifies **AC-1, AC-11, AC-12, AC-13**

## Build plan

1. Core: `PitSetup` as a minigame kind, `config.places.pit`, the pit choose phase, the table roll and
   coin flip, `pitMode` / `pitBet` / `pitPick` with the opponent's picks, the play action and settle;
   tests for the draft rule, lock, leave, cap, payout and draw. Satisfies **AC-2, AC-4, AC-5, AC-6, AC-7, AC-9, AC-10**
2. Wager: `pitMode('wager')` uses `rollWager` / `playWager`; drop `wager` from `MINIGAMES`; update
   `practice.ts`, `PlacesTab.tsx` and `MinigameScreen.tsx` where they list it. Satisfies **AC-3**
3. Map: `shop` becomes `pit` in defs, map types, generation (calm rule), acts, lanes (trade road keeps
   pits, breather signature becomes the rest), node icons, theme, format, map scenery and life. Remove the
   caravan: place roll, `cartChoices`, mark, `promisesPassed` line, `finishBattle` line, event, top bar
   chip, store, sites, art and asset entries. Save version 17 and the save phase check. Satisfies **AC-1, AC-12, AC-13**
4. Remove the shop: actions, `rollShop`, `config.shop` (component price into `places.inn`), `ShopOffer`
   renamed `Offer`, the UI; then grep `shop|caravan|cart` over `src` and `tests` until clean. Satisfies **AC-11**
5. Opponent AI and `npm run pit` (greedy bot against the AI, 500 pits, win rate per first picker and per
   star level); tune `ai`; add the script to `package.json`, README and AGENTS.md. Satisfies **AC-8, AC-13**
6. Bot and sim: the bot joins pits; `sim` before (on the current commit) and after; keep the act 1 win
   rate within 5 points, raising Inn stock or recruit points if needed; log in `docs/PLAN.md`.
   Satisfies **AC-11b, AC-13**
7. Design suggestions round for the pit screen (choose, bet with the coin, the draft table with the pick
   log, placement in drafted fighters mode); you pick. Satisfies **AC-14**
8. Build the picked pit screen (ink on paper, `--pm-*`, `.plate`, `.btn`, tooltip tokens), the board
   editor's drafted fighters mode, and the places tab entry with forced counts and act floor.
   Satisfies **AC-1, AC-9, AC-13, AC-14**

## Consequences

**Positive**:
- The shop and the Inn no longer overlap; the map gains a skill gamble.
- Betting has one home.

**Negative / tradeoffs**:
- Fewer units, components and rerolls per run; the bot's win rate may drop and need retuning.
- The opponent AI is new code that must be kept near 50% as units change (`npm run pit` guards it).
- Old saves are dropped.

**Neutral**:
- The wager game no longer appears at minigame places.
- The trade road lane keeps pits but loses caravans; the breather lane's signature becomes the rest only.

## Follow-up

- [ ] After a few playtests, check whether 3, 6, 9 bets feel right against the wager game's 5, 10, 15.
- [ ] The `smugglers_cart` event (unrelated to the caravan) stays; confirm it still reads well without shops.
