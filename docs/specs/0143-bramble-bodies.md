# 0143: The Bramble Pact drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 units were one shared body in six neon colours, with a sword, a bow or a staff. Nothing about them said briar, and the
three stars of a line differed by a hue.

## Change

`src/art/sprites/kit/bramble.ts` draws them from joints (`kit/joints.ts`), as specs 0131, 0139, 0140 and 0142 did for other
factions. Faces are in `kit/brambleHeads.ts`, seven new weapons in `kit/weapons.ts`. Each line has its own body, and one idea runs
through the faction: **the briar grows with each star**: in bud, all thorns, in full bloom.

| Line                                                  | Body    | What sets each star apart                                                                                        |
| ----------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- |
| Bramble Imp, Briar Imp, Thornwarden                   | imp     | an acorn cup and a slab of bark; a thistle for hair, a spiked shield; a horned helm, a gate of woven briar       |
| Bramble Archer, Thornstalker, Thorn Marksman          | dryad   | a closed bud; half open, her bow in leaf; a flower wider than her shoulders, a cloak of petals                   |
| Briar Crone, Thorn Matriarch, Mother of Brambles      | crone   | bent under a thicket; briars risen behind her; a gown that is one great rose                                     |
| Bramble Stalker, Briar Stalker, Bramble Reaper        | stalker | a hood and one hooked thorn; two, and a mane of red leaves; horns, a cloak of briars, a scythe that is one thorn |
| Thorncaller, Briar Lord, The Briar Crown              | lord    | twig antlers; a stag's full spread; he floats on roots before a wreath of thorns                                 |
| Bramble Heart, Briar Colossus, The Thicket That Walks | hedge   | a rose burning in its ribs; bark slabs and boughs; the whole thicket in flower                                   |

The faction's silhouette piece (spec 0130) is now a garland of briar roses in place of loose thorn spurs. The six Bramble ramps are
retuned from neon to hedge green, rose, nightshade blue, thistle, dog rose yellow and moss skin; no other faction uses them. The
side's colour is one large cloth on every unit; they had none before. When one falls, a heap of briar is left with a flower on top.

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/brambleBodies.test.ts`: each line has its body, no two units share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every unit shows its side's cloth. Plus the sprite, faction
look and silhouette tests.
