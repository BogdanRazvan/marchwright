# 0031 · The sumo line (Eastern Empire)

**Status**: Built 2026-11-30, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-11-30
**Authorized by**: raz-modex, in chat ("add a rare tank to the eastern empire"; approved the three
character sheets drafted with the character builder skill)

## Character sheets

1. **Rikishi**: a heavy young sumo wrestler, a topknot, a dark mawashi. Rare, 1 star, melee, default
   priority, slow turn, tank, Vanguard, high defense and low attack. Passive Tsuppari: a melee hit on
   him may shove the attacker back a cell. Active Tachiai: charges his target and stuns it. Upgrades to Sekiwake.
2. **Sekiwake**: a bigger, ranked wrestler. Rare, 2 stars, slow turn, tank and disabler. Passive
   Braced: a shield the first time he drops below half health. Active Oshidashi: pushes his target 2
   cells back (stunned if blocked) and taunts the enemies next to him. Upgrades to Yokozuna.
3. **Yokozuna**: the champion with the white rope. Rare, 3 stars, normal turn, tank and support, very
   high defense. Passive Shiko: stomps every few seconds, damaging and slowing adjacent enemies.
   Active Rope of Heaven: taunts every enemy within 2 cells and gains armor and magic resist. Line ends.

## Assumption built on

- **Price**: rare, cost 2 (worth 4 and 12 evolved), like the other rare lines.
- **Numbers**: Tsuppari 25% chance, 2s cooldown; Tachiai 120 physical and a 1s stun; Braced 25% max
  health for 6s at 50% health; Oshidashi 160 physical, 2 cells, 1.5s stun if blocked, 3s taunt;
  Shiko every 6s, 150 physical and −25% attack speed for 3s; Rope of Heaven 3s taunt in 2 cells,
  +50% armor and magic resist for 3s.
- **Looks**: KayKit Barbarian with bare hands (the unarmed punch and kick clips; their contact frames
  measured from the rig and added to `clipTiming.ts`), a cape from 2 stars, gilded at 3. Pixel sprites:
  three sumo builds, `sumo`, `sumo2` and `sumo3` (`torso_sumo*`), one per rank and each fatter than the
  last: a round belly, a thick mawashi in the garb colour and heavy thighs, generated from one belly
  profile so the shading matches. Your call (2026-11-30): much fatter than other units, fatter with rank.

## Code area

`src/content/characters/empire/{rikishi,sekiwake,yokozuna}.ts`, `src/art/sprites/kit/{humanoid,parts}.ts`,
`src/art/sprites/units/`, `src/render3d/clipTiming.ts`, `tests/sumo.test.ts`.

## Requirements

- AC-1: the line is rare, Eastern Empire, Vanguard, melee tanks, 1 to 3 stars.
- AC-2: each passive and active works in battle (tests/sumo.test.ts).
- AC-3: `npm run stars` has no link under the floor and no peer outlier; bot win rate 25 to 40%.

## Ratify

Recorded by /develop through the character builder skill. Run `/architect sumo line` to ratify it.
