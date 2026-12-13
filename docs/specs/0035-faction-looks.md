# 0035 · Faction looks

**Status**: Built 2026-12-01, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-12-01
**Authorized by**: raz-modex, in chat (the Winter Jarl's cape "looks more like a templar faction unit.
we need to make sure the factions are distinct in some way visually"; "yes, write the visual signature
per faction")

## Decided

Each faction has a visual signature: what its people wear and carry. It lives as data in
`src/art/factionLooks.ts` (`FACTION_LOOKS`) and is checked on every sprite by `tests/factionLooks.test.ts`:

- **Marks**: kit pieces or colours only that faction uses. Every unit shows at least one, except summons
  and a short `pending` list of units still to redraw.
- **Exclusive**: a mark of one faction on another faction's unit fails the test.
- **Never**: pieces a faction never wears.

The kit sprite now records what it was built from (`SpriteDef.kit`: build, weapon, off hand, back
piece, mount, and the armour, legs, garb, trim and headwear ramps), so the test reads the drawn unit.

## The signatures

| Faction         | Signature                 | Marks (one is enough)                                                                                                                                                                     | Never                                          |
| --------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Templars        | Plate and faith           | bright steel plate; a kite or badge shield; a crossbow or a lance; a quiver; on horseback; templar gold trim; a prayer book in the bare hand                                              | a fur pelt                                     |
| Eastern Dynasty | Lacquer, silk and the Way | dark lacquered plate; red lacquer armour; shinobi black; monk saffron or rust; daoist jade or onmyoji indigo; dynasty red trim; a sumo build; shuriken, bo, wand or knife; a second blade | a fur pelt                                     |
| Northmen        | Fur, iron and frost       | a fur pelt; a hand axe                                                                                                                                                                    | plate armour; a cloth cape; bright steel plate |

- **Templars**: bright steel plate over white linen and crimson tabards, gold trim, the team cape on
  the knights; shields, crossbows, longbows with quivers, lances and horses; clergy in linen and crimson
  robes, praying from a book in the bare hand.
- **Eastern Dynasty**: dark lacquered plate with crimson cords, red lacquer on the foot soldiers,
  shinobi in night black, monks in saffron and rust, daoists in jade, onmyoji in indigo, sumo wrestlers
  in a mawashi; spears, paired blades, knives, shuriken, the bo, wands and talisman books.
- **Northmen**: fur pelts over leather and dark mail, braids and beards, hand axes, greataxes and round
  shields; frost blue lives in their magic, not their cloth.

## Assumption built on

- **Written from the current art**: every unit already showed a mark of its own faction except the
  **Ashen Marshal** (ash-grey plate, ember trim), who read as a dark knight of no faction. Your call
  (2026-12-01): redrawn in bright templar steel with templar gold trim, keeping his skull mask, iron
  crown, ember eyes, dark iron and greatsword. The pending list is empty.
- **Shared on purpose**: the team colour (tunic, tabard and cape cloth), gold trim, round shields,
  bows and two-handed axes appear in more than one faction. They are not marks.
- **Hand-drawn pilots** (Genin, Marshal) have no kit record and are skipped.
- **Only the sprites are checked**. The 3D models (`looks.figure`) are not part of this rule.

## Requirements

- AC-1: every faction trait has a signature in `FACTION_LOOKS`.
- AC-2: no unit shows another faction's mark or one its faction never wears.
- AC-3: every non-summon unit outside `pending` shows a mark of its faction; a pending unit that gains
  one fails the test until it leaves the list.

## Ratify

Run `/architect faction looks` to ratify it.
