# 0124. The Living Library, who copy the enemy's spells

**Date**: 2026-12-14
**Status**: Accepted (the user asked for the Living Library from the 20-faction ideas page on 2026-12-14, design
option O, and the build ran unattended; every judgment call below is marked Assumed)

## Summary

A fifteenth faction: the Living Library, six lines (18 units plus the paper worm summon: 2 common, 2 rare, 1
unique, 1 legendary): scribes, librarians, footnotes, bookworms, ink blots and readers. Their trait, Bound in
Ink, copies pages: when a member's skill lands on an enemy, that enemy's skill becomes the team's page, and the
next member to cast also casts the page right after its own skill. At six members every enemy a member's
skill hits is also silenced for 2 seconds. Blurb: "Every spell is written down somewhere. They have the book."

## Context

The Mirror Order (spec 0123) answers enemy skills by sending them back and, at its top tier, by casting the
last one instead of its own. The Library copies on purpose: it picks the page by whom its own skills hit, and
casts it on top of its own skill. Nothing in the game silenced a unit before: a stun stops everything, a silence
only the skill.

## Requirements

**Acceptance criteria**:

- **AC-1**: The `library` trait applies at 3 to 5 members (tier 1) and 6 (tier 2), distinct unit ids,
  summons not counted.
- **AC-2**: With the trait, a member's own (non-echo) cast whose first targets include an enemy (else whose
  current target is an enemy) stores that enemy's skill as the team's page, when the enemy has mana and a skill
  it casts from mana. The next member to cast (itself included) casts its own skill, then the page (an `echo`
  `abilityCast` with the page's id), and the page is spent.
- **AC-3**: A `silence` effect stops the target from casting its skill (mana casts and every-Nth-attack casts)
  for its duration; its mana still fills. The view shows a `silence` status.
- **AC-4**: At tier 2, every enemy a member's skill damages is silenced for 2 seconds (`onAbilityHit`).
- **AC-5**: `rewrite` (Errata): the target's attack damage and armor trade values for its duration, as they
  stand when it lands (a `rewritten` status).
- **AC-6**: Each line's active and passive works in battle (`tests/livingLibrary.test.ts`).
- **AC-7**: 18 sprites plus the paper worm, each with the faction's vellum cloth (`FACTION_LOOKS`) and none of
  another faction's marks; no two read as the same figure.
- **AC-8**: Balance: trait tiers inside their bands, every unit within ±0.25 of its cost peers where the
  tool allows, every star step over the floor, no rarity breaks (`factions`, `power`, `stars`, `evolutions`,
  `sim`).

## The lines

| Line                                                | Class, rarity                     | Active                                                                                                                     | Passive                                                                      |
| --------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Scribe → Copyist → Illuminator                      | marksman, common, ranged          | Word of Power: 120/140/170% magic, then Burn (2 fire stacks), Slow (−30/35/40% speed) or Fall (stun 1/1.25/1.5s) at random | Copywork: when he or an ally casts, +6/8/10 mana                             |
| Librarian → Archivist → Keeper of the Closed Stacks | vanguard, common, melee           | Shush: silences enemies within 1/1/2 cells for 2/2.5/3s, a 12/16/20% health shield for 4s                                  | Quiet, Please: once, under half health, silences and taunts adjacent enemies |
| Footnote → Marginalia → Errata                      | mystic disabler, rare, ranged     | Errata: 130/150/180% magic on the highest-star enemy, its attack damage and armor trade for 4/5/6s                         | Strike Out: every 3rd hit drains 15/20/25 mana                               |
| Bookworm → Bookwyrm → Index Dragon                  | mystic summoner, rare, ranged     | Paper Worm: 1/1/2 worms a cast, up to 1/3/3; with the cap reached each gets a 20/25/30% shield                             | Bookmark: each of his worms that falls gives him 25/30/35 mana               |
| Ink Blot → Ink Golem → Ink Colossus                 | blade, unique, melee              | Blot: 140/160/190% magic on the target and its neighbours, 40/45/50% miss chance for 3/3.5/4s                              | Blotting Paper: each kill heals 15/18/22% of his health                      |
| Reader → Storyteller → The Last Chapter             | mystic support, legendary, ranged | The End: every ally heals 8/10/12% of its health; every enemy takes 60/70/80% magic and dies under 10/12/15%               | Once Upon a Time: Library allies start the fight with +15/20/25 mana         |

Summon: `paper_worm` (380 health, melee); Eats Words: each hit moves the target's buffs to the worm.

## Assumed (to ratify)

- **Assumed**: tiers at 3 and 6 ("at least"), as on the ideas page.
- **Assumed**: "copies the page" means the enemy skill a member's own skill aimed at (its first targets, else
  its current target); the page waits for the next member to cast, the writer included, and is cast on top of
  that member's own skill, once. Summons and every-Nth-attack skills never write or hold a page.
- **Assumed**: "redacted" is a 2 second silence from any member's skill damage, the tier 6 bonus only.
- **Assumed**: the Scribe's word is rolled at random each cast (`pickOne`), not chosen.
- **Assumed**: the Scribe line is a marksman (the ideas page says mystic): with four mystic lines the faction
  would stack the mystic class far past its other lines.
- **Assumed**: Errata trades attack damage and armor (the ideas page's "attack and armour swap") of the
  highest-star enemy.
- **Assumed**: "The End: if your side is far ahead, every enemy under 15% health dies" is an execute under
  10/12/15% health on every cast, with a small hit on every enemy and a heal for every ally; the "far ahead"
  condition is dropped (no engine piece reads the score of a fight).
- **Assumed**: rarities: the Scribe and the Librarian common, the Footnote and the Bookworm rare, the Ink Blot
  unique, the Reader legendary.
- **Assumed**: the sprite kits avoid every other faction's marks: no wand or dagger (Empire), no prayer book in
  a bare hand (Templars), no wings (Northmen), no plate in dark steel; the Ink Blot line is living ink (night
  skin).

## Engine additions

`TraitThreshold.ink` (`pages`), effects `silence` and `rewrite`, `Unit.silenceUntil`, `Battle.ink` (each team's
ink faction and page), `openInk`, `turnPage` (called from `cast()` after the own skill), `silence()`,
`rewrite()`; the cast check and `castFree` skip a silenced unit. The view treats `silence` as a control status.

## Follow-up

- A visible page on the board (the copied skill's icon over the next caster) would read better than the echo
  cast alone.
- Library: show the held page on the trait tooltip during a fight.
- The `power` tool measures the Bhikkhu Monk (a fixed 2★ teammate) beside the 2★ shooter of median damage, so
  every new ranged 2★ can move it and break the rarity ladder. The Library keeps two of its ranged 2★s under
  the Pilum Hurler's damage to hold that median; fixing the fallback teammates in `starPower.ts` would end it.
