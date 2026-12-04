# Step 3: quest, prisoner, encounter

## Summary

Three places that deal in units, built as place events (umbrella spec). A quest sends one of
your units away, and it comes back changed at a marked camp ahead. A prisoner is a unit you
can't recruit yet, freed by a fight, a ransom or a faction pass. An encounter is a wandering
band you duel, bribe, fight, recruit from or trade with. What each holds shows on arrival.

## Quest

**On the map**: a quest place, and a camp mark (a small tent) on a place 2 to 4 floors ahead
(set in map generation, 0001). The camp place still works as usual.

**On arrival**: 2 quests rolled from `src/content/quests.ts` (the `places` stream; only quests
whose `acts` include this act and whose `minFloor` is reached; no repeats in a run). Each shows
its needs, its cost, and its reward. You pick one and a unit, or leave. Only one quest at a time:
while a unit is away, a quest place says "Your unit is still away" and offers only Leave.

**Needs versus cost**: needs (`factionOnBoard`, `classOnBoard`, `units`, `starUnits`) are
checked; a cost (`pay`) is spent when you send the unit.

**Realistic by act** (a static content test): in act 1, no need asks for 3★, faction or class
needs ask for 3 at most, and a `starUnits` need asks for one 2★ at most and only from floor 8.

**While away**: the unit, with its items, sits in `RunState.away: { unit, quest, camp, from } |
null`. It can't be fielded, merged or sold. You can't send your last board unit.

**Return**: visiting the camp place returns the unit before the place opens: to the board if a
board slot is free, else the bench. If both are full, it waits and returns at the next place you
visit with room. Merges are checked as for any new unit. Passing the camp's floor without visiting
it: the unit returns without reward at the act's rest floor (21).

**Rewards**: `evolve` (the unit gains one star: a single unit evolution, opening the existing
evolution choice with `uids: [uid]` and nothing consumed), `item` (a combined item, `rewards`
stream), `gold`, `stats` (permanent, on that unit), `recruit` (a 1★ unit; `places` stream).

**Starting pool** (`src/content/quests.ts`; numbers tunable):

| Quest                  | Acts | From floor | Needs                   | Costs  | Reward                               |
| ---------------------- | ---- | ---------- | ----------------------- | ------ | ------------------------------------ |
| Train with the masters | 1, 2 | 6          | none                    | 8 gold | the unit evolves one star            |
| Hunt the ridge beast   | 1, 2 | 3          | a Marksman on the board | none   | a combined item                      |
| Escort the pilgrims    | 1, 2 | 3          | 2 Templars on the board | none   | 12 gold, +10% health on the unit     |
| Raid the coast         | 1, 2 | 3          | 2 Northmen on the board | none   | 18 gold                              |
| Carry the tribute      | 1, 2 | 3          | none                    | 6 gold | a 1★ unit of the sent unit's faction |
| Walk the barrows       | 1, 2 | 3          | 1 Barrow Host unit      | none   | +15% attack on the unit              |
| Settle a border feud   | 1, 2 | 5          | 2 Eastern Dynasty units | none   | a combined item and 6 gold           |
| Find the lost company  | 1, 2 | 5          | 5 units owned           | none   | a random 2-cost unit                 |

## Prisoner

**On arrival** (`places` stream): the prisoner is a 1★ unit of the lowest rarity whose recruit
odds are 0 on this floor (`economy.rarityOdds`), never Legendary in act 1; if every allowed rarity
is open, the highest allowed. The guards are one faction picked from the factions in the act's
`enemyPool`, fielded from that pool (the whole pool if too few).

**Choices**:

- **Faction pass**: 2 or more of your board in the guards' faction → take the prisoner, free.
- **Pay the ransom**: `config.places.prisoner.ransom` by rarity: 6, 9, 14, 20 gold.
- **Fight the guards** (chosen fight, `context: 'prisoner'`): budget × 1.1
  (`config.places.prisoner.guardMult`). Win: the prisoner joins, no other reward. Lose: health by
  the loss rule, never below 1; the prisoner stays caged and the place ends.
- **Leave**.

The prisoner joins like a recruit (board if room, else bench). With no room anywhere, the three
freeing choices are disabled with "No room in your warband".

## Encounter

**On arrival** (`places` stream): a band from `src/content/encounters.ts`, with its champion
marked. Six bands to start: Northmen raiders, Templar penitents, Barrow wanderers, a Dynasty
patrol (these four can **Join**), and a sellsword company and a pilgrim train (these two
**Trade**). Members are drawn from each band's list, sized by the floor's budget.

- **Duel** (chosen fight, `context: 'duel'`): pick one unit; it fights their champion 1 against 1
  on open ground (no terrain), with its items, straight to the battle view. It returns to its
  slot after. Win: the champion's best item if it carries one, else 8 gold. Lose: your unit is
  wounded; no health lost.
- **Bribe**: `ceil(3 + floor / 2)` gold (`config.places.encounter.bribe`); nothing gained.
- **Fight the band** (chosen fight, `context: 'encounter'`): win pays the floor's battle reward
  × 1.5; lose costs health by the rule, never below 1.
- **Join** (Join bands, needs 2 of your board in its faction): one member (1★) joins free.
- **Trade** (Trade bands): you see the unit they offer and swap one of yours (not your last
  board unit) for it.

There is no Leave: bribing is the way past.

**Wounds**: `OwnedUnit.wounded?: true` (−30% health in battle), cleared after the next battle it
fights or after 3 floors, whichever comes first (`woundedUntil` floor stored). A bandage shows on
its card.

## Value sourcing

| Action           | Value                   | Source                                                                  |
| ---------------- | ----------------------- | ----------------------------------------------------------------------- |
| quest arrival    | 2 quests                | `src/content/quests.ts` + `places` stream − `seenQuests`                |
| quest send       | camp, fallback floor    | the camp mark (`MapNode.mark.from`), fixed rest floor                   |
| quest reward     | item / unit             | `rewards` stream / `places` stream                                      |
| prisoner         | rarity, unit, guards    | `rarityOdds[floor]`, `playerUnitPool`, act `enemyPool`, `places` stream |
| prisoner         | ransom, guard budget    | `config.places.prisoner`                                                |
| encounter        | band, members, champion | `src/content/encounters.ts` + `places` stream                           |
| duel             | battle input            | `startPlaceBattle`: your unit vs the champion, open ground              |
| bribe, fight pay | gold                    | `config.places.encounter`                                               |

## Bot

Quest: send its weakest bench unit (or weakest board unit if no bench) when a quest's needs are
met; prefer `evolve`, then `item`. Prisoner: pass > pay if gold after ≥ 6 > fight if its team
power beats the guards' > leave. Encounter: join > duel with its strongest unit if it outpowers
the champion > bribe if gold ≥ bribe + 6 > fight. Team power comes from a pure `teamPower` moved
into `src/core` (step 5 needs it too).

## Requirements

- **AC-2.1**: A quest place shows 2 quests; sending a unit removes it from board and bench;
  visiting the camp returns it with the reward; missing the camp returns it at floor 21 without
  reward; one quest at a time.
- **AC-2.2**: Every quest passes the static realism test.
- **AC-2.3**: A prisoner is a unit you can't recruit on that floor; pass, ransom and a won fight
  each free them; a lost fight leaves at least 1 health and the prisoner caged.
- **AC-2.4**: An encounter always offers duel, bribe and fight; join only with the faction need
  met; trade only for trade bands. A lost duel wounds the unit, which clears after one battle or
  3 floors.
- **AC-2.5**: The bot plays all three; sim before and after go in `docs/PLAN.md`.

## Build plan

1. [x] `away`, `seenQuests`, `wounded`; outcome kinds `sendAway`, `recruit`, `fight`; single unit
       evolution, satisfies **AC-2.1**
2. [x] Quest content, realism test, arrival roll, return at camp and fallback, tent mark, satisfies
       **AC-2.1**, **AC-2.2**
3. [x] Prisoner roll, choices, guard fight context and payout, satisfies **AC-2.3**
4. [x] Bands, duel and band fight contexts, join, trade, wounds, satisfies **AC-2.4**
5. [x] Icons (quest: a scroll; prisoner: a cell door; encounter: crossed banners), dock text, weights
       on, `teamPower` in core, bot, sim, `npm run check`, commit, satisfies **AC-2.5**
