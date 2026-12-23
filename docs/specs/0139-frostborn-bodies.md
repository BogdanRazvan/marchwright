# 0139: The Frostborn drawn as people of the ice

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 19 Frostborn (`northmen`) used the shared living body: the same trunk, legs and blue shirt, with another small
head and another flat coloured fur. White fur was one tone. A Harpooner, a Whaler and a Sea Wolf Jarl were one man with
three hats.

## Change

`src/art/sprites/kit/frostborn.ts` draws them from joints, as spec 0131 did for the Barrow Host. The pose, the bend of
limbs and the animations moved out of `undead.ts` into `kit/joints.ts`, which both kits share; a new faction's kit only
draws one pose of its body. Three bodies:

- `warrior`: broad shoulders, thick arms, fur boots; `bulk` 0 to 3 widens him.
- `maiden`: slim, a mail skirt, greaves.
- `seer`: a robe to the ground, wide sleeves.

One idea runs through the faction: **the frost takes more of them with each star.** Rime first, then blue skin
(`skinFrost`) and ice growing from the shoulders (`ice` 0 to 3). `kit/frostHeads.ts` holds the faces, hair, beards and
headgear; `curvedPart` in `kit/weapons.ts` the new weapons.

| Line                                 | Body    | What sets each star apart                                                                            |
| ------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------- |
| Raider, Reaver, Frostbane            | warrior | topknot; spectacle helm and rime; blue skin, ice horns, a greataxe of ice                            |
| Bearsark, Berserker, Ulfhednar       | warrior | a bear's head for a hood; mohawk and war paint; a dark wolf's head, crouched                         |
| Shieldmaiden, Valkyrie, Brynhild     | maiden  | iron cap and braid; winged helm and white wings; gold mail, crown and wider wings                    |
| Harpooner, Whaler, Sea Wolf Jarl     | warrior | sealskin parka; bobble hat, huge beard and belly; orca hood, whale ribs, a barbed trident            |
| Ice Priest, Winter Lord, Fimbul King | seer    | bent white hood, shadowed face, fox, crook; a fan of ice, book, snowflake staff; a king in a glacier |
| Rune Carver, Runemaster, Galdr Elder | seer    | inked scalp and a rune stone on his back; cowl and raven; blind under a stag's skull                 |
| The Frost Jarl (boss)                | warrior | twice the size: black iron, mammoth tusks, a greataxe of ice                                         |

Second pass (same day): the head, arms, weapon, shield and shoulders each cast a shadow on what lies behind them (`raise` in
`frostborn.ts`), robes hang in pleats, and warriors stand on longer legs. A caster's free hand opens to the side as he
casts, so his face always shows.

The side's colour is always one large cloth (kilt, tunic, robe or front panel), and the shields are painted in it.
The faction's silhouette piece stays the shaggy fur mantle (spec 0130), redrawn fuller. Two new ramps, theirs alone:
`snow` fur in four tones and `skinFrost`.

## Not changed

The hidden 3D models behind the sprites (`looks.body`, `looks.props`, `looks.figure`); the battle and the board show only
the sprites. Every other faction's sprites are the same pixels as before the move to `joints.ts`.

## Checks

`tests/frostborn.test.ts`: every unit has one of the three bodies, no two share a body with the weapon left out (33%,
`tests/spriteBodies.ts`, shared with the Barrow Host), a third star shows more ice than its first, a thrown harpoon leaves
the hand. Plus the sprite, faction look and silhouette tests.
