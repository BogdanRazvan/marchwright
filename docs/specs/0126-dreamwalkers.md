# 0126. The Dreamwalkers, who fight in the Dream

**Date**: 2026-12-15
**Status**: Accepted (the user asked for the Dreamwalkers from the 20-faction ideas page on 2026-12-14, design
option Q, and the build ran unattended; every judgment call below is marked Assumed)

## Summary

A seventeenth faction: the Dreamwalkers, six lines (18 units plus the summoned dream sheep: 2 common, 2 rare, 1
unique, 1 legendary): sleepers, dream knights, nightmares, counting sheep, sandmen and insomniacs. They put enemies
to sleep, and a sleeper is in the Dream: a second world on the same board, where only dreamers and Dreamwalkers
reach it. Their trait opens the fight with the enemy's hardest hitter asleep and sends every member into the Dream
while an enemy sleeps: there the waking enemies can't pick them, and they fall on the sleepers. Blurb: "Half
the battle happens where you cannot see it."

## Context

The ideas page priced a full second board layer as the most expensive engine change on the list. The Dream here is
one rule on targeting, not a second board: each unit is in the waking world or in the Dream, and a unit can only
pick (attack, or aim a skill at) a unit in its own world; an awake Dreamwalker picks in both. Everything else stays shared: cells, movement and areas.
The check sits where every pick already goes through (`hiddenFrom`), so attacks, single-target skills, taunts and
siege batteries all follow it.

## Requirements

**Acceptance criteria**:

- **AC-1**: The `dream` trait applies at 3 to 5 members (tier 1) and 6 (tier 2), distinct unit ids, summons not
  counted.
- **AC-2**: Sleep (`sleep` effect): the target is asleep for its seconds, in the Dream. It doesn't act (its mana
  still fills), and only units in the Dream and awake Dreamwalkers can pick it. Areas reach both worlds. A unit that
  never sleeps (`dreamer.wakeful`), an egg, or an untouchable unit shrugs it off.
- **AC-3**: While an enemy of a team with the trait sleeps, every member of the team (summons too, not a wakeful
  one) is in the Dream: no waking enemy can pick it, and it only picks sleepers. The view shows a `dream` status on
  each, and both worlds fade like forest cover.
- **AC-4**: At the start, the enemy (tier 1) or two enemies (tier 2) with the most attack damage fall asleep for 3
  seconds. Members deal 30% (tier 1) or 35% (tier 2) more to sleepers.
- **AC-5**: At tier 2, a sleeper hit by a member in the Dream wakes stunned for 0.5 seconds.
- **AC-6**: `dreamer.seesBoth` (every Dreamwalker) picks in both worlds while awake; `dreamer.vsSleepersPct` deals
  that much more damage to sleepers; `rouse` ends the target's sleep, stun and root; the `sleepers` target kind picks
  every sleeping unit of a team.
- **AC-7**: Each line's active and passive works in battle (`tests/dreamwalkers.test.ts`).
- **AC-8**: 18 sprites plus the dream sheep, each in the faction's dusk mauve (`FACTION_LOOKS`) and none of another
  faction's marks; no two read as the same figure.
- **AC-9**: Balance: trait tiers inside their bands, every unit within ±0.25 of its cost peers, every star step over
  the floor, no rarity breaks (`factions`, `power`, `stars`, `evolutions`, `sim`).

## The lines

| Line                                           | Class, rarity                   | Active                                                                           | Passive                                                                           |
| ---------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Sleeper → Lucid → Oneiromancer                 | mystic disabler, common, ranged | Lull: 130/150/190% magic on her target, asleep 2.5/3/3.5s                        | Heavy Eyes: each hit, −6/8/10% attack speed for 3s, up to 5 times                 |
| Dream Knight → Somnambulist → Waking Lord      | vanguard, common, melee         | Rouse: a 12/15/18% shield; he and allies within 2 cells wake and heal 6/8/10%    | Sleepwalker: never sleeps or dreams; every 6s the enemies by him are taunted 1.5s |
| Nightmare → Night Hag → Mare Queen             | blade, rare, melee              | Night Ride: 170/200/250% on her target, then asleep 1.5/2/2.5s                   | Feeds on Fear: 100% more damage to sleepers                                       |
| Counting Sheep → Ram of Dreams → Golden Fleece | mystic summoner, rare, ranged   | Count Sheep: 1/1/2 dream sheep a cast, up to 2/3/4                               | Counted Out: when a sheep falls, the enemies by it sleep 1.5/2/2.5s               |
| Sandman → Dustman → The Sandman                | mystic disabler, unique, ranged | Sand Cloud: 110/130/160% magic on the target and its neighbours, asleep 2/2.5/3s | Dreamdust: every 10/9/8s the enemy with the most mana sleeps 1.5/2/2.5s           |
| Insomniac → Watcher → The Unsleeping           | marksman, legendary, ranged (4) | Night Watch: 180/220/300% on his target, then 120/150/200% on every sleeper      | Unsleeping: never sleeps or dreams, 25% more damage to sleepers                   |

Summon: `dream_sheep` (420 health, melee); Drowsy Fleece: every second the enemies next to it lose 5% attack speed
and 8% move speed for 2s, up to 5 times.

Numbers above are the first draft; `docs/PLAN.md` has the tuned ones.

## Assumed (to ratify)

- **Assumed**: the Dream is a targeting rule, not a second board: units in different worlds can't pick each
  other, but share cells, paths and areas (an area spell reaches both worlds). The ideas page's "a second layer of
  the same board" would split pathing and the view as well.
- **Assumed**: tiers at 3 and 6 ("at least"), as on the ideas page.
- **Assumed**: "Dreamwalkers can step into the Dream" became automatic: while any enemy sleeps, every member is in
  the Dream (and out of it when the last sleeper wakes). The trait also opens the fight with the hardest hitter
  asleep (3s; two of them at six), and members deal more to sleepers, so the trait does something without a
  sleeper in the team.
- **Assumed**: a sleeper doesn't act. The first draft let it fight on against dreamers ("it now fights in the
  Dream"); that measured at +0% for the trait, as the members only chased sleepers that hit back.
- **Assumed**: every Dreamwalker, while awake, picks in both worlds (`seesBoth`): without it a line's own sleep
  took its target out of its own reach, and the lines measured 0.3 to 0.8 under their cost peers.
- **Assumed**: "a sleeping enemy who is hit in the Dream wakes up stunned" stuns it when its sleep ends, not at the
  hit (a hit that woke it at once would shut the Dream the moment it opened).
- **Assumed**: the Dream Knight's "wakes allies and heals them as they wake" ends sleep, stun and root on allies near
  him and heals them; he never sleeps or dreams himself, so the waking enemies always have someone to fight.
- **Assumed**: the Nightmare's "double damage to sleepers" is +100% on every hit on a sleeper; her active strikes
  first and then lulls, so the strike itself isn't doubled.
- **Assumed**: "drowsy, slower each second" is a stacking attack and move speed slow from the sheep's fleece; a
  fallen sheep puts the enemies by it to sleep (the line's passive).
- **Assumed**: the Insomniac "shoots into both worlds" never sleeps or steps into the Dream, so he always picks in
  both worlds; he deals 25% more to sleepers, and his skill hits every sleeper.
- **Assumed**: rarities: the Sleeper and the Dream Knight common, the Nightmare and Counting Sheep rare, the Sandman
  unique, the Insomniac legendary.
- **Assumed**: the sprites wear dusk mauve with moon-pale trim, not the ideas page's night violet: violet and slate
  are already the Coven's, the mages' and the Moonbound's, and the sprite test read them as the same figures. The 3D
  looks keep night violet.

## Engine additions

`TraitThreshold.dream` (`openSleepSec`, `openCount`, `wakeStunSec`, `vsSleepersPct`), `PassiveDef.dreamer`
(`wakeful`, `seesBoth`, `vsSleepersPct`), the `sleep` and `rouse` effects (`sleep` is control: an untouchable unit shrugs it off), the
`sleepers` target kind, `Unit.sleepUntil` and `Unit.wakeStun`, and on the battle `dream`, `dreamOpen`, `anySleep`
with `armDream`, `openDream`, `asleep`, `dreaming`, `sameWorld`, `sleep`, `wake` and `updateDreams`. `hiddenFrom`
hides a unit in the other world; a taunt from the other world doesn't hold; a battery never fires into the Dream.
The view shows `asleep` and `dream` and fades both.

## Follow-up

- A dream overlay on the board (a soft violet haze over the sleepers' cells) would read better than the fade.
- The battle report could count the time each side spent in the Dream.
