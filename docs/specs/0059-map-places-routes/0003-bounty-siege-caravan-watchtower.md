# Step 4: bounty, siege, caravan, watchtower

> **2026-12-10:** the watchtower is removed from the game (asked: "just remove watchtower from the game").
> Its node, event, config and `scout` outcome are gone; `RunState.scouted` stays for the event that scouts
> the act boss (spec 0109). See `docs/PLAN.md`.

## Summary

Four places that shape your route. A bounty names an elite ahead you promise to beat. A siege
holds your board through 3 waves, and you may leave after any wave. A caravan cart follows you to
a marked shop. A watchtower shows what waits on the next floors. Bounty, caravan and watchtower
are place events; the siege has its own phase.

## Bounty

**On the map**: the bounty place's target elite carries a red seal mark (set in map generation,
0001).

**On arrival**: accept the contract or leave. One open bounty at a time
(`RunState.bounty: { target: NodeId } | null`); with one open, the place offers only Leave.

**Outcome**: beating the target pays `config.places.bounty.reward` (15 gold and a combined item,
`rewards` stream) on top of the elite's own reward. Losing to it, or passing its floor without
fighting it, costs `config.places.bounty.forfeit` (8 gold, or all you have if less), never health,
and closes the bounty.

## Siege

**Phase** `siege: { node, wave: 0 | 1 | 2 | 3, banked: { gold: number; item: boolean } }`,
validated in `checkRun`.

**On arrival**: the 3 waves are rolled (`enemies` stream; budgets × 1.0, 1.3, 1.6 of the floor's, `config.places.siege.waveBudget`).
You place your board once in the prepare screen; after Ready it can't be moved until the siege
ends.

**Waves** (chosen fights, `context: 'siege'`): the whole board heals fully between waves and every
unit fights each one; each wave is stronger than the last. (Changed 2026-12-07: survivors used to
carry their health and the fallen sat out; `hpPct` and `hpEnd` stay in the battle engine.)

**Rewards**: each won wave banks gold: 5, then 8, then 12 (`config.places.siege.waveGold`); wave 3
also banks a combined item. Between waves: **next wave** or **leave** (you get all banked).
Losing a wave: health by the loss rule (never below 1); you get the banked reward minus the last
wave's gold (so losing wave 3 pays 5 + 8 − 8 = 5), no item, and the siege ends.

## Caravan

**On the map**: the destination shop carries a cart mark (set in map generation, 0001).

**On arrival**: take the cart or leave (`RunState.caravan: { shop: NodeId } | null`). While you
have it, a small cart sits by your gold in the top bar.

**Outcome**: visiting the marked shop with the cart: every price there is halved when you buy,
rounded up, and one combined item (`rewards` stream) is free. The cart is lost if you lose a
battle in which your board fights (battle, elite, muster, prisoner, band, siege, bounty target;
not a duel, brawl, gauntlet or minigame), or pass the shop's floor without visiting it. No other
cost.

## Watchtower

**On arrival** (an event with one outcome, `scout`): for every place you can reach in the next 4
floors of this act (not the boss), the offer is rolled now and stored in
`RunState.scouted: Record<NodeId, Scouted>`:

- `{ kind: 'enemy'; team: BattleUnitSetup[] }` for battles, elites and the muster battle (from
  `enemies`, items included);
- `{ kind: 'offer'; rolled: Rolled }` for prisoners, encounters and quests (from `places`).

Picking a scouted place shows its line (portraits with stars and items) or its offer in the dock.
Arriving uses the stored roll; terrain stays seeded by node as today. `checkRun` validates
`scouted`; entries for floors behind you are dropped.

## Value sourcing

| Action     | Value                       | Source                                                       |
| ---------- | --------------------------- | ------------------------------------------------------------ |
| bounty     | target                      | the seal mark (`MapNode.mark`)                               |
| bounty     | reward, forfeit             | `config.places.bounty` + `rewards` stream                    |
| siege      | wave teams                  | `generateEnemies` × the budget multipliers, `enemies` stream |
| siege      | rewards                     | `config.places.siege`                                        |
| caravan    | destination, discount, item | the cart mark, `config.places.caravan`, `rewards` stream     |
| watchtower | stored lines and offers     | `enemies` and `places` streams at tower time                 |

## Bot

Bounty: accept if its team power beats the target's budget. Siege: go on while its board's team
power beats the next wave's. Caravan: always take it, and route to the shop. Watchtower: route
picks avoid scouted lines stronger than its board.

## Requirements

- **AC-3.1**: A bounty marks its target; beating it pays; losing to it or passing its floor
  forfeits gold, never health.
- **AC-3.2**: A siege runs up to 3 waves on one placement, the board heals between waves, each wave is stronger, you may leave
  after any won wave, and a lost wave pays the banked gold minus the last wave's.
- **AC-3.3**: A delivered caravan halves that shop's prices (rounded up) and gives a free
  combined item; a lost board battle or a missed shop loses it.
- **AC-3.4**: After a watchtower, every reachable battle, elite, muster, prisoner, encounter and
  quest in the next 4 floors shows its line or offer in the dock, and arriving gives exactly that.
- **AC-3.5**: The bot plays all four; sim before and after go in `docs/PLAN.md`.

## Build plan

1. [x] `hpPct` and `hpEnd` in the battle engine, battle tests, satisfies **AC-3.2**
2. [x] Bounty state, seal mark, contract event, payout and forfeit, satisfies **AC-3.1**
3. [x] Siege phase, wave flow, panel between waves, satisfies **AC-3.2**
4. [x] Caravan state, cart mark, top bar cart, shop discount, loss rules, satisfies **AC-3.3**
5. [x] Watchtower `scouted`, dock preview, stored rolls on arrival, satisfies **AC-3.4**
6. [x] Icons (bounty: a nailed notice; siege: a tower under fire; caravan: a cart; watchtower: a tower
       with an eye), dock text, weights on, bot, sim, `npm run check`, commit, satisfies **AC-3.5**
