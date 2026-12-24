# 0153. Rationale

## Context

Bosses are the end of each act, and losing to one ends the run. They should be the hardest fight of the
act. They are not. The naive bot, over 400 runs (seeds 1, 1001, 2001 and 3001, 100 runs each, on the working
tree of 2026-12-24), gives:

| Boss | Reached | Beaten | Win rate |
|---|---|---|---|
| Ashen Marshal (act 1) | 332 | 275 | 83% |
| Iron Shogun (act 2) | 182 | 171 | 94% |
| Frost Jarl (act 3) | 104 | 104 | 100% |

Whole runs were won 26% of the time (104 of 400). The causes:

- **Stats.** The change of 2026-12-22 (act difficulty for 15 floor acts) cut the boss floor's stat multiplier
  to 0.75, 0.88 and 0.88. It covers the boss and the escort.
- **Skills.** Each boss has one skill, and nothing changes as the fight goes on.
- **Repetition.** Every run meets the same three bosses doing the same thing.

The reward is missing by configuration: `economy.bossGold` is 0, and the act cleared screen only has a
"March on" button.

Two limits shape the work. Overtime damage starts at 30 seconds, so boss skills need short timers. Every stat
gain for the player lasts 5 fights (spec 0108), so a reward can't be a permanent stat buff.

## Options considered

### Option 1: Raise the stat multipliers only

**Pros**: one line per act, no engine work.
**Cons**: a longer version of the same dull fight. It answers "too easy" but not "no real abilities".

### Option 2: Hand made fights, with fixed skills per boss

Nine bosses, each with three set skills in a set order.

**Pros**: each fight can be paced by hand, and there is far less to balance.
**Cons**: a boss is fully known after one meeting, which wastes the hidden skills.

### Option 3: Five skills per boss, three rolled (chosen)

**Pros**: 60 orders of skills per boss, so a boss you know can still surprise you. Skills are plain data.
**Cons**: no order is hand paced, and an unlucky roll can be harder than the average.

## Rationale

You asked for three bosses per act and three skills out of five. Making each rolled skill a phase keeps the health
bar, the notches and the surprise from the first version of this spec, and adds no second system beside them.
Skills reuse effects the engine has. The only new ones are `duel` and a small addition to `winterPulse`.

The choices below were left to this spec:

- **All skills repeat.** Any skill can open the fight or end it, so a one time skill would be worth little as an opener.
- **Old casts and passives go.** Kept, they would be a fourth skill that is never hidden. The best parts moved into
  the skill lists.
- **Health holds at the mark.** Strong teams land blows big enough to cross both marks at once, which would delete
  the fight.
- **Any three skills may meet.** No banned pairs for now. AC-17 catches a skill that is far too strong or weak.
  Runner up: sort skills into openers and finishers, if a skill proves unfair in one place.
- **Boss and skills come from the seed, not from new saved state.** Older saves then keep working.
- **Gold 15 and 20.** You wanted gold that counts but doesn't make the run much simpler. An elite pays 8, a siege 30.

Whole run wins will fall. With today's normal floors, 70/60/50% bosses put them near **7%** before the prize
helps (0.83 × 0.70 × 0.66 × 0.60 × 0.61 × 0.50). You chose to let the run get harder.
