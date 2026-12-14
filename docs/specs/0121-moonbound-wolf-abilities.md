# 0121. The Moonbound's wolf skills

**Date**: 2026-12-14
**Status**: Accepted (the user approved the six skills on 2026-12-14: "yes, build the wolf abilities"; every
judgment call below is marked Assumed)

## Summary

Once a Moonbound turns wolf (spec 0120) it stops casting its human skill and casts its line's wolf skill
instead, on the same mana bar. One skill per line, shared by its three stars, with per-star numbers. Every
wolf already fights in melee (range 1, spec 0120); the wolves now drop their weapons in the art too.

## The sheet

| Line | Wolf skill | What it does (1★ / 2★ / 3★) |
|---|---|---|
| Cursed Hunter, Silverbolt, Moonhunter | **Moonstalk** | Stealth 1.5 s; leaps beside the enemy with the least health, 170 / 185 / 210% attack damage, and it takes 15% more damage from everyone for 4 / 4 / 5 s. |
| Farmhand, Ripper, Bloodmoon Beast | **Gorge** | Marks the target for 2 s and bites for 150 / 160 / 175%; heals 100% of the damage. A marked enemy that dies (to anyone) while a Farmhand-line wolf stands: that wolf grows 8% max health for the fight (stacks) and heals 8%. |
| Pack Runner, Pack Stalker, Packlord | **Hamstring** | Leaps on the most hurt enemy (by health %), roots it 1.5 / 2 / 2.5 s, bites for 180 / 200 / 230%, then 100 / 110 / 130% more per other Moonbound beside it. |
| Moon Priestess, Howling Seer, Voice of the Moon | **Blood Howl** | Allies within 2 cells (and her): +20 lifesteal, +30% attack speed for 4 / 5 / 6 s; enemies next to her stunned 1 / 1.2 / 1.5 s. |
| Hulking Brute, Ironhide, Moon Colossus | **Maul** | Trades cells with his target (an enemy), 160 / 180 / 210%, stunned 1.5 / 2 / 2.5 s. |
| Alpha, Elder Alpha, Wolf King | **Alpha's Roar** | Every Moonbound: for 8 s, its next 3 basic hits bite again for 50 / 55 / 65% of its attack damage and heal it that much. Enemies next to him: −30% armor for 4 / 5 / 6 s. |

## Engine

- `passive.wolf.ability` (`UnitDef`): the wolf's skill. `turnWolf` sets the unit's ability to it (and whether
  it needs a target); the mana it has stays. Content lists it as `abilities.wolf` in a character file;
  `units.ts` fills `passive.wolf.ability` and registers the skill; `content.ts` rejects an unknown one.
- `swap` gets `foe`: the owner trades cells with an enemy. Never a boss or a statue, a unit underground, or
  across a siege's wall.
- No other new effects: Moonstalk is `stealth` + `leap` + damage + a `damageTakenMult` buff; Gorge's growth is
  an `onEnemyDeath` trigger with `targetHas: 'gorged'` and `form: 'wolf'` on the line's passive; Hamstring
  uses `perPackmate`; Alpha's Roar is a buff with 3 charges and an `onAttackHit` trigger.

## UI

- Library, Wolf view (spec 0120 toggle): the ability block shows the wolf skill. Man view: one line under the
  skill, "As a wolf, the <name> casts <skill> instead."
- Battle inspector: a turned unit shows its wolf skill. The cast label and ink sign come from the cast event's
  ability id, with a `SIGNS` entry per wolf skill.

## Acceptance criteria

1. A turned Moonbound casts only its line's wolf skill after turning; a human never casts one.
2. Every Moonbound line has its wolf skill, the same id across its three stars.
3. Each skill does what the sheet says (one battle test each in `tests/moonbound.test.ts`).
4. Moonbound trait tiers in band (3–5.5% per slot), Moonbound units within ±0.25 of their cost peers, and
   every Moonbound star step over the +100% floor.

## Assumed

- **Moonstalk's prey** is the enemy with the least health anywhere, not only in the back line (the engine's
  `lowest` target; it lands beside the prey, the free cell nearest the hunter, not strictly behind it).
- **Gorge's growth** goes to any Farmhand-line wolf alive when a gorged enemy dies, not only the one who bit.
- **Hamstring's extra bites** count every Moonbound beside the prey, human or wolf, and are dealt by the
  runner (one hit per packmate), not separate attacks by each packmate.
- **Alpha's Roar** goes to every Moonbound; with the Alpha turned, Lead the Pack has already turned them all.
- **Moonrise at 6 Moonbound** comes every 7 s (not 5 s), heal 10%, +20% attack speed; at 3, every 6 s, heal
  22%, +50%. With wolf skills on all six the old 6-tier measured 6.6–9.9% per slot; the band is 3–5.5%.
- **Numbers** were tuned down from the first draft (Gorge healed 200% of a 250% bite and put the Farmhand
  0.95 over his peers).
