# 0104. Rationale: siege as three fights

## Context

The siege (spec 0059 step 4, restyled in spec 0097) is three waves of the same kind of battle on one
board. Spec 0097 raised the enemy half into a wall walk and added a climb cost, but you said it still
does not look or play like a real siege. Round 2 of the design suggestions offered twelve looks. You
picked option L (a giant siege tower over the fight) and went further: the siege should be a story in
three fights. First the wall, then the courtyard, then the lord in his keep.

The forces:
- `src/core` is pure and deterministic, so every new rule has to read only the battle input and the
  seeded `Rng`.
- The engine has no idea of walls or of units that cannot be targeted, apart from stealth (which ends
  when the unit attacks). It does have a pathfinder (`pathStep`) that already handles walls of terrain
  (river and rock), a single move function (`moveToward`), and a summon path for making units partway
  through a fight.
- The board is 8×8, with the enemy in rows 0 to 3, and many abilities assume that.
- Team size is at most 7.
- Balance must be measured with numbers before and after (`AGENTS.md`).

## Options considered

### Option 1: Keep three waves, add only the look

Draw ladders, towers and the catapult as pictures, and change the copy for each wave.

**Pros**:
- Nothing changes in balance or in the engine.

**Cons**:
- Exactly what you rejected: it looks like a siege but plays like three field battles.

### Option 2: Three fights, each with small engine rules switched on by the input (chosen)

A `siege` block on `BattleInput` turns on the ladder wall, the off-board shooters, and the stage. The
run rolls the three fights, lays out fights 2 and 3 by reach, and pays all or nothing.

**Pros**:
- Every rule is small and in one place (`pathStep`, `moveToward`, a battery timer, the target filter),
  and every one is off for normal fights.
- Replays carry their own rules, so a replay plays and looks the same.

**Cons**:
- The biggest change to the siege so far: three themes, two new engine concepts, a new phase.

### Option 3: Towers and catapult as real units that cannot be targeted

Put the shooters on the grid as units with an `untargetable` flag.

**Pros**:
- Reuses every unit system (attacks, projectiles, stats log).

**Cons**:
- They take cells, they show up in team counts, traits and the win check, and every "all enemies" or
  "all allies" effect would need to skip them. You picked off-board shooters.

### Option 4: Enemies arrive in groups partway through the courtyard fight

Use the summon path to bring enemy groups in from the sides and the back.

**Pros**:
- Feels more like an ambush.

**Cons**:
- Harder to read and to balance than a ring. You picked the ring.

## Rationale

You chose the shape of each fight yourself: ladders one climber at a time with a nearby landing,
off-board shooters, a ring for the courtyard, a lord who is a random unit made stronger, placement
once with formation by reach, full healing, and all or nothing with gold plus a choice of item or unit.
The spec turns those choices into the smallest rules the engine can hold.

The ladder is a pathing edge plus a lock, not a new kind of terrain, because `pathStep` already skips
river and rock. A wall that is open only at ladder columns is one more condition in the same place.

Blocking reach 1 attacks across the wall is needed. Without it, melee units on both sides of the seam
would trade blows without ever climbing, and the ladders would not matter.

Shooters live outside `units` so that no target list, trait count or win check has to learn to skip
them. They reuse the archer's and trebuchet's real stats, so their damage follows the same armour math
and the same floor scaling as the rest of the game.

Formation by reach is the rule you picked. Using the `range` stat (with items) keeps it simple and
works for every class. Keeping the placed order inside each group makes it predictable.

The lord is a random top-star unit with a bonus, as you asked. His strength and the fight budgets start
from today's numbers and are tuned against today's per-wave win rates, so a siege stays about as risky
per fight as it is now, while the bigger prize pays for losing the leave option.

Decisions I made for you (each can be changed in review):
- **Ladder columns 1, 4 and 6**: they leave gaps of two and one columns, so ranged units have room
  between ladders. The runner up was 2 and 5.
- **Landing order** (nearest, then the lower row, then the lower column): it lands the climber forward
  on the wall rather than spilling sideways. The runner up was reading order.
- **Leaps cross the wall**: a leap is a rare signature move, and jumping a wall reads well. The runner
  up was blocking every crossing but the ladder.
- **Defenders cannot step down**: as you chose, defenders hold the wall.
- **Prize unit's faction** is the one you field most, at prisoner rarity plus one: it "complements"
  your team and reuses the prisoner path. The runner up was a unit from a line you already own.
- **Starting numbers**: `prizeGold` 30 (above today's best case of 25), catapult at 60% of a
  trebuchet's damage (its splash hits many), `lordBonusPct` 50, keep budget 1.1 (the lord's bonus
  carries the rest). All of these are tuned in build step 10.
- **Old saves convert** to the new series and are not kept on the old rules: one code path, and the
  project is solo.

## References

None (you kept the spec clean).
