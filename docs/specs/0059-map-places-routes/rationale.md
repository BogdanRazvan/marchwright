# 0059. Map places and routes: rationale

## Context

The act map (spec 0058) is a branching road of 15 floors with seven kinds of place: battle,
elite, shop, event, rest, treasure and boss. Generation (`src/core/map/generate.ts`) walks
paths upward and picks a type per node by weight. Run flow (`src/core/run/run.ts`) gives each
type a phase. Route choice today mostly trades fights for shops and rests; once you know the
weights, there is little to weigh.

You want the map to go beyond what most games of this kind do: places with their own rules
(quests that take a unit away, prisoners, encounters, minigames, bounties, sieges, a caravan, a
watchtower), and roads where you knowingly give something up. It must stay a battle game:
battles and events still fill most places. You also want longer acts, and board slots found on
the map without punishing any route.

Forces: `src/core` must stay pure and seeded (`AGENTS.md`); every number is content; the bot
must play every place so `npm run sim` keeps measuring balance; the game is in development, so
old saves may be dropped. Board slots today: 3 growing to 7 by floor, plus 4 bought (11 at most),
on a 32 cell half board.

> ⚠️ Premise note: this topic spans five independently buildable decisions (map foundation,
> three place groups, two minigame groups). This spec is an umbrella with one child per step, so
> each step can be built, balanced and committed alone. Eleven minigames in a battle game is the
> main risk: each is its own small UI. They are kept rare (weight 5 of about 104) and step 5
> lists them so any can be cut without touching the rest.

## Options considered

### Option 1: Add places onto today's map

Keep 15 floors and the current generator; add the new types as more weights.

**Pros**:

- Least change to generation, balance tables and tests.
- Cheapest to balance: today's sim baseline stays comparable.

**Cons**:

- 15 floors can't hold quests that span 2 to 4 floors, bounties, two muster floors and a
  treasure floor without squeezing battles out.
- No road data: tolls, bridges and closures need edges that carry information.

### Option 2: A place framework with longer acts (chosen)

Grow acts to 22 floors; add per edge road data, a phase per place, battle contexts, two seeded
streams, and content files per place kind.

**Pros**:

- Room for promises that span floors while battles still fill most places.
- Each new place is data plus a small rules module; the next quest or band is content.

**Cons**:

- Longer runs, and every scaling table and map test changes at once.
- The framework comes before any visible new place (step 1 ships tolls, muster and the
  ravine, but no new place with its own panel).

### Option 3: A different map shape (a free roaming overworld)

Replace the branching road with a region map you move around freely.

**Pros**:

- Most novel; backtracking and regions make routes rich.

**Cons**:

- Throws away spec 0058, just built and approved.
- Free movement removes the "give up" choice you asked for: you could go back for anything.

## Rationale

Option 2 is the only one that gives promises across floors room to matter (quest camps 2 to 4
floors on, bounties up to 6) while battles keep their share, which you asked for. A road that
carries data (tolls, bridges) and a dock that subtracts reachable sets turn "giving something
up" into something you see, without adding clutter to the spec 0058 map.

Board slots: each act has two muster floors that collapse into a single muster battle, the way
the first battle does today, so every route crosses it, and the slot comes win or lose. That
meets your rule that no path is punished, and keeps 2 bought slots for players who want to spend
on width. 13 slots (7 + 2 + 4) stays well inside the 32 cell half board and close to today's 11.
Enemy teams grow with the muster slots (not the bought ones), so the extra width isn't free power.

Places as events: quest, prisoner, encounter, bounty, caravan and watchtower are "choose an
option, get an outcome", which `EventDef` and `eventChoose` already do (requirements, outcomes).
Extending events with rolled offers and a few outcome kinds avoids about seven new phases and
their save checks (cross check finding, your call). Only the siege and the minigames hold running
state and get a phase.

Health instead of lives (your idea, refined): over 44 places, 3 lives make every loss equally
heavy. A floor base plus 2 per standing enemy star makes a close loss cheap and a rout costly,
and gives places a graded price. Fights you choose at a place can't take you below 1 health, so
a gamble never ends a run; the boss still does.

Minigames get a single icon and a game rolled on arrival (no repeat until all have been seen).
Eleven icons would clutter the map, and the place's real choice is whether to spend a step on a
gamble at all. Dexterity scores come from the UI into a pure rules function, so the core stays
deterministic and the bot can feed it a modelled score.
