# 0125. The Hourglass Monks, who rewind the fight

**Date**: 2026-12-15
**Status**: Accepted (the user asked for the Hourglass Monks from the 20-faction ideas page on 2026-12-14, design
option R, and the build ran unattended; every judgment call below is marked Assumed)

## Summary

A sixteenth faction: the Hourglass Monks, six lines (18 units plus the summoned past self: 2 common, 2 rare, 1
unique, 1 legendary): clock knights, chroniclers, sand novices, moths of hours, sundial keepers and the child of
yesterday. Their trait, Rewind, turns the clock back once a fight: when a member would die, every member goes
back a few seconds, to where it stood, with the mana and the health it had then. At six the enemies lose the mana
they gained since. Blurb: "You killed them three seconds ago. Try again."

## Context

Other second chances in the game save one unit: the Jonin's death ward, the Valkyrie's catch, a Templar's last
stand, the Barrow Host's risers. The Rewind saves the whole order at once and undoes their last seconds,
so the enemy must win the same fight twice. The deterministic core keeps every unit's place, health and mana
every half second while a team can rewind (`Unit.past`), so going back is a lookup.

## Requirements

**Acceptance criteria**:

- **AC-1**: The `hourglass` trait applies at 2 to 3 members (tier 1, 3 s), 4 to 5 (tier 2, 5 s) and 6 (tier 3,
  6 s and the enemies' mana), distinct unit ids, summons not counted.
- **AC-2**: With the trait, the first time a member (not a summon) would die, it does not: every living member
  of the faction, and that one, goes back the tier's seconds. Each takes the mana it had then, moves to the
  cell it stood on if that cell is free, loses its ailments, and takes the health it had then if that is more
  than it has now; the one that would have died takes its health then outright. Once a fight.
- **AC-3**: At tier 3, every enemy's mana goes back too, never up.
- **AC-4**: The view sees the rewind: a `rewind` status on each member, `heal`, `mana` and leap `unitMoved`
  events, and `unitRevived` for the one that would have died.
- **AC-5**: `sureShot` (the Chronicler line's Foreseen): its basic attacks can't be dodged or blocked (dodge,
  the Bhikkhu's first blocks, a `block` effect).
- **AC-6**: Each line's active and passive works in battle (`tests/hourglassMonks.test.ts`).
- **AC-7**: 18 sprites plus the past self, each with the faction's dusk ochre (`FACTION_LOOKS`) and none of
  another faction's marks; no two read as the same figure.
- **AC-8**: Balance: trait tiers inside their bands, every unit within ±0.25 of its cost peers, every star step
  over the floor, no rarity breaks (`factions`, `power`, `stars`, `evolutions`, `sim`).

## The lines

| Line                                                   | Class, rarity                      | Active                                                                                                                | Passive                                                                                    |
| ------------------------------------------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Clock Knight → Pendulum Knight → Second Hand           | vanguard, common, melee            | Pendulum: 130/150/180% to every enemy next to him, they are taunted 2/2.5/3s, a 10/14/18% health shield               | The Twelfth Hour: every 12s a blow on his target for 600/800/800% of his attack damage     |
| Chronicler → Prophet → The Foreseer                    | marksman, common, ranged           | Foretold: 170/230/270% on the enemy with the most mana, which loses 30/40/50 mana                                     | Foreseen: his shots can't be dodged or blocked; every 3rd lands again 1s later (60/70/80%) |
| Sand Novice → Time Monk → Abbot of Hours               | mystic support, rare, ranged       | Quicken: he and allies within 2 cells get +25/25/30% attack speed and +20/20/30% move speed for 4/4/5s, 10/15/20 mana | Borrowed Time: every 5s the most hurt ally heals 6/7/8% of its health                      |
| Moth of Hours → Dusk Moth → Last Moment                | blade, rare, melee                 | Slow Time: 140/160/190% to the target and its neighbours, −50% attack and move speed for 2.5/3/3.5s                   | Between Seconds: every 3rd hit, he strikes again                                           |
| Sundial Keeper → Noon Priest → High Noon               | mystic dps, unique, ranged         | Noon Ray: a beam through the target and 2 cells past: 150/170/200% magic and a burn                                   | High Noon: every 12s the sun strikes a row of up to 6/6/8 enemies for 260/260/320% magic   |
| Child of Yesterday → Old Man of Tomorrow → The Eternal | mystic summoner, legendary, ranged | Yesterday: calls his past self (1/1/2 a cast, up to 1/2/3); with the cap out, each heals 30/40/50%                    | Older Each Hour: each cast, +8/10/12% attack damage and +6/8/10% health, up to 3 times     |

Summon: `yesterdays_self` (520 health, melee); Déjà Vu: every 2nd hit, it strikes again.

## Assumed (to ratify)

- **Assumed**: tiers at 2, 4 and 6 ("at least"), as on the ideas page (the Dragon Cult has the same ladder).
- **Assumed**: the rewind lengths are 3 / 5 / 6 seconds (the ideas page: 3 / 5 / 5). Tier 3 measured no stronger
  than tier 2 at 5 seconds, so it goes back one second further.
- **Assumed**: "every Monk goes back: place, health and mana" keeps a member's health if it is higher now (a
  rewind never hurts a Monk); the place only when that cell is free; ailments end; buffs, shields and stuns stay.
  Summons never set it off, but a past self goes back with the rest.
- **Assumed**: "enemies' last cast is rewound: their mana goes back" is every enemy's mana going back the same
  seconds, never up (an enemy that cast meanwhile already has less, so it loses nothing).
- **Assumed**: The Twelfth Hour hits 6× / 8× / 8× his attack damage, not the ideas page's 12×: at 12× the Clock
  Knight stood +0.46 over his cost peers.
- **Assumed**: Foretold aims at the enemy with the most mana and drains it ("stops a spell before it happens");
  "shots land a second in the future" became the never-dodged passive and the echo shot a second later.
- **Assumed**: Slow Time is −50% attack and move speed ("acts at half speed"), on the target and its neighbours.
- **Assumed**: High Noon fires every 12 seconds (the ideas page: "at 12 seconds"), on the row of the most hurt
  enemy (the `row` target).
- **Assumed**: the past self is one summon for all three stars; the Child line grows by more of them, not by a
  stronger one.
- **Assumed**: rarities: the Clock Knight and the Chronicler common, the Sand Novice and the Moth rare, the
  Sundial Keeper unique, the Child legendary.
- **Assumed**: the sprite kits avoid every other faction's marks: no quiver or crossbow (Templars), no wand,
  saffron or dagger (Empire), no hand axe or pelt (Northmen), no sand or turquoise (Sultanate).

## Engine additions

`TraitThreshold.rewind` (`sec`, `enemyMana`), `PassiveDef.sureShot`, `Unit.past`, `Battle.rewind` with
`armRewind`, `notePast` (every half second, kept as far back as the longest rewind), `pastOf` and `turnBack`
(called from `die()` before anything else). The view shows the `rewind` status in the faction's ochre.

## Follow-up

- A board-wide rewind effect (the sand running back) would read better than the per-unit marks.
- The battle report could name the rewind: "The Hourglass Monks turned back 5 seconds".
- At 6 the trait measures about as strong as at 4 (+19% against +20% team power); the enemy mana it takes is
  worth little against teams that cast rarely.
