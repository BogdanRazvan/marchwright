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
- **Later blows of the same action land** (settled 2026-12-25). At first every blow after the one that reached a mark was
  lost until the action ended, so an item's bonus damage did nothing twice a fight. Letting them all land freely was the
  other end: a long combo could kill the boss before his last skill joined. So they land, but he keeps 1 health until
  the skills he reached have joined. Runner up: cut the whole action, which is simpler but punishes teams that hit
  many times. The bot's win rates barely moved: 70.1, 62.3 and 52.0%, from 70.0, 62.2 and 52.2%.
- **Any three skills may meet.** No banned pairs for now. AC-17 catches a skill that is far too strong or weak.
  Runner up: sort skills into openers and finishers, if a skill proves unfair in one place.
- **Boss and skills come from the seed, not from new saved state.** Older saves then keep working.
- **Gold 15 and 20.** You wanted gold that counts but doesn't make the run much simpler. An elite pays 8, a siege 30.

Whole run wins will fall. With today's normal floors, 70/60/50% bosses put them near **7%** before the prize
helps (0.83 × 0.70 × 0.66 × 0.60 × 0.61 × 0.50). You chose to let the run get harder.

### Update, 2026-12-25: the prize, the floors and more items

The first AC-18 let the prize add at most 5 points to the next act's clear rate, and kept floors 1 to 14 as they were.
Measured over 1700 bot runs, the prize added about 20 points in act 2 (53.7% against 33.8%) and 12 in act 3 (52.7%
against 40.8%). The ways to fix it:

- **Pay less gold.** Rejected by you: the gold should stay at 15 and 20.
- **Harder floors in acts 2 and 3 (chosen).** The prize stays worth having, and the next act grows to match it. The
  cost is that a run without a good prize feels the harder floors in full.

You also asked for more items in a run. A common item from every second won battle is steady and easy to notice, and
the harder floors were tuned with it in place. The result is 38.5% for act 2 and 44.0% for act 3, inside the limits.

So AC-18 no longer measures the prize alone. It measures the whole package against the new bosses without
the prize, the items or the harder floors (not against the game before this spec, where the bot won 26% of runs). The prize by
itself is still worth far more than 5 points, on purpose.

### Update, 2026-12-25: Offering and the drag rule

`/check verify` found two places where this spec and the game said different things. In both the game was right:

- **Drags with no free cell.** This spec said no drag. But it also named the `over` pull's rule, and spec 0135 says that
  pull falls back to a line. One rule for every drag is easier to learn than a second one only for bosses.
- **Offering's shield.** The line read as if the Hollow King always got it. He shares the effect with the Bone Priest,
  which shields the most hurt, and the skill's text in the game says so.
