# 0122. The Dragon Cult, who feed an egg until it hatches

**Date**: 2026-12-14
**Status**: Accepted (the user asked for the Dragon Cult from the 20-faction ideas page on 2026-12-14 and
the build ran unattended; every judgment call below is marked Assumed)

## Summary

A thirteenth faction: the Dragon Cult, six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary):
acolytes, scale guards, ember monks, kobold diggers, hoard keepers and wyvern riders. Their trait, The Egg,
puts a dragon egg on the middle of the team's back row before the battle. Every skill a cultist casts feeds
it; full, it hatches into a dragon that fights for the rest of the battle: a Dragon Whelp at 2 cultists, a
Drake at 4, a Great Dragon at 6. Broken first, it never hatches. Blurb: "Feed the egg. Everything else is
just waiting."

## Context

The twelve factions before it give stats, summons on a clock, a cannon (spec 0112), applause (spec 0119)
and wolf forms (spec 0120). None asks the team to protect a thing that pays off later. The cannon is the
closest engine model: a trait threshold that places a unit before the fight (`placeCannon`, `cannonSpot`),
and a member's cast that speeds it up (`hurryCannon`).

## Requirements

**Acceptance criteria**:

- **AC-1**: The `cult` trait applies at 2 to 3 cultists (tier 1), 4 to 5 (tier 2) and 6 or more (tier 3),
  distinct unit ids, summons not counted.
- **AC-2**: With the trait active, a `dragon_egg` (summon, never moves or attacks) stands on the free cell
  nearest the middle of the team's back row (`cannonSpot`). Without the trait there is no egg.
- **AC-3**: The egg's mana is its hatch meter. Each cast (and echo) by a unit of the trait's faction feeds
  it the tier's `egg.feed`; `feedEgg` effects feed it more. Basic attacks, blows on the egg and items never
  give it mana.
- **AC-4**: Full, the egg hatches at once: it leaves the board (`unitDied` with `left`), the tier's dragon
  stands in its cell at full health and fires `onBattleStart`, then every ally hears `onEggHatch` (the
  dragon is the event target). A broken egg never hatches. The dragon is a summon and doesn't decide the
  battle.
- **AC-5**: Dragon's Hoard (`passive.hoard.pct`): when the egg hatches, the dragon gets that % more health
  and attack damage for each living ally carrying it.
- **AC-6**: New target kinds `mostMana` (the unit with the most mana, never the owner, a unit without mana or
  the egg; ties to the nearest) and `egg` (the egg while it stands, else the dragon). New effect
  `drainMana { amount, feed? }`: the target loses up to `amount` mana; with `feed` it goes to the egg, or to
  the dragon once hatched. New `onAllyAttacked` filter `allyEgg`.
- **AC-7**: The six lines below work as written (`tests/dragonCult.test.ts`).
- **AC-8**: Each unit has its own figure and pixel sprite with the Cult's ember mark and none of another
  faction's; the egg and the three dragons are drawn by hand.
- **AC-9**: Every tier inside its band in `npm run factions` (at least, 3 to 5.5% per slot); no Cult 1 star
  beyond ±0.25 of its cost peers in `npm run power`; every star step over +100%, 0 rarity breaks in
  `npm run stars`.
- **AC-10**: Every tooltip number comes from a `{...}` token.

## The lines

| Line | Class, rarity | Active | Passive |
| --- | --- | --- | --- |
| Acolyte → Zealot → Dragon Priest | mystic, common, range 3 | Offering: heals the most hurt ally, feeds the egg 15/20/30; 3★ also shields the egg or dragon | Devotion: an ally dying within 2 cells feeds the egg 20/25/30 |
| Scale Guard → Wyrm Guard → Dragon Knight | vanguard, common, melee | Wyrmshield: shields himself and the egg or dragon (15% of his health), taunts the enemies next to him 1.5/2/2.5s | Sworn to the Egg: when an enemy's basic attack hits the egg, he leaps to it and strikes (150/170/220%); 2★ on it stuns 1s; once per 4s |
| Ember Monk → Flame Tongue → Dragon Breath | blade, rare, melee | Dragon's Breath: magic damage and burns on his target and 2/3/4 cells behind it | Kindled: when the egg hatches, attack speed +25/30/40% for the rest of the fight and his hits burn |
| Kobold Digger → Kobold Chief → Kobold King | mystic summoner, rare, range 3 | Dig Up: 1/2/2 kobolds, up to 2/3/4 of his standing | Tunnel Crew: 1/1/2 kobolds at the start. Each kobold hit feeds the egg 4, its death 10 |
| Hoard Keeper → Gold Warden → Treasurer | mystic support, unique, range 3 | Tribute: magic damage on the enemy with the most mana, which loses up to 20/30/40 mana into the egg or dragon | Dragon's Hoard: the dragon hatches with +15/25/40% health and attack damage |
| Wyvern Rider → Sky Lancer → Wyrm Lord | blade, legendary, melee | Sky Dive: leaps on the enemy with the most mana, 180/240/260%, empties its mana; 2★ stun 0.75s; 3★ the mana feeds the egg or dragon | Wyrm Bond: when the egg hatches, full mana and +25/30/40% attack speed for the rest of the fight |

Summons: `dragon_egg` (420 health), `dragon_whelp` (Flame Bite), `drake` (Fire Breath down a line, range 2),
`great_dragon` (Inferno on the densest knot, Wingbeat knocks back on hatching), `kobold`.

## Assumed (to ratify)

- **Assumed**: the 2/4/6 "at least" shape, as the ideas page drew it, though the faction-builder skill steers
  factions away from that ladder. It stays inside the band at every tier.
- **Assumed**: Dragon's Hoard grows the dragon instead of the page's "+2 gold after the fight", which would
  need run-reducer plumbing; it keeps the line about the egg.
- **Assumed**: feed per cast 10 / 12 / 9 by tier, the egg at 420 health and modest dragons (whelp 520 health,
  drake 1250, great dragon 1600), all tuned down from the first draft to land the bands; the egg is a decoy
  enemies hit too, which drives most of the tier 1 value.
- **Assumed**: echoed casts (two mystics) feed the egg like any cast, as they hurry the cannon.
- **Assumed**: the dragon, a summon, doesn't decide the battle; a broken egg never hatches.
- **Assumed**: Dragon's Breath and Fire Breath hit the target and then the line behind it (a `line` with
  `beyond` alone skips the target).
- **Assumed**: the sprite kits differ from the 3D props where the sprite test needed distinct figures (the
  Wyvern Rider swings a glaive, the Kobold Digger a shovel, the Treasurer carries a hoard pack).

## Engine additions

`TraitThreshold.egg`, `PassiveDef.hoard`, trigger `onEggHatch`, filter `allyEgg`, targets `mostMana` and
`egg`, effects `feedEgg` and `drainMana`; `Battle.placeEgg`, `feedEgg`, `feedFromCast`, `hatch`. The egg
skips `act()` and ignores `gainMana`.

## Follow-up

- The egg's sprite is small (20 pixels); a bigger egg or a hatch animation would read better.
- Library: show the dragon each tier hatches into on the trait card.

## Changed on 2026-12-28

Asked for by the user, so the cultists are worth fielding without the egg. The numbers are in `docs/PLAN.md`.

- **AC-3**: once the egg has hatched, everything that would feed it (casts, `feedEgg`, `drainMana` with `feed`) gives the dragon that mana instead.
- **Devotion** (Acolyte line) also heals the most hurt ally. **Kindled** and **Wyrm Bond** give part of their attack speed from the start of the fight, with or without the egg.
- Later that day, the other three passives: **Sworn to the Egg** also answers a melee enemy that strikes a ranged ally (`orShooter`), **Shinies** also takes mana from the enemy hit, and **Dragon's Hoard** also gives mana, at each
  of his casts, to the ally with the most.
