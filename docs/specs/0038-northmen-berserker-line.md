# 0038 · The Northmen berserker line

**Status**: Built 2026-12-01, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-12-01
**Authorized by**: raz-modex, in chat ("add another northern common unit line, something like a
berserker that sacrifices defense for extra dps and that can also throw axes"; picked the drafted
sheet as is)

## Character sheets

1. **Bearsark**: wild red mane, forked beard, bare chested under a brown bear pelt, two hand axes.
   Common, 1 star, cost 1, melee, default priority, very fast turn, dps, Blade, very low defense, high
   attack speed. Passive Berserk: his attacks deal up to 50% more as he loses health. Active Hurled
   Axe: an axe at the farthest enemy, chilling it. Upgrades to Berserker.
2. **Berserker**: red mohawk, braided beard, blue war paint, bare chested under a grey wolf pelt,
   two hand axes, a bandolier of throwing axes. Common, 2 stars, very fast turn, dps. Passive Blood
   Rage: Berserk up to 75%; the first time he drops below half health, 40% faster attacks but half his
   armor and magic resist for the rest of the battle. Active: two axes, at the farthest enemy and the
   nearest ranged one. Upgrades to Ulfhednar.
3. **Ulfhednar**: horned iron cap, long dark hair, forked beard, frost-lit eyes, leather jerkin under
   a black wolf pelt, a greataxe and a bandolier of throwing axes. Common, 3 stars, gilded. Blood Rage
   with Berserk up to 90% and 50% faster attacks. Active: three axes, at the farthest enemy, the
   nearest ranged one and a random one. Line ends.

## Engine

None: Berserk is the existing `damageWhenHurt` stat, Blood Rage an `onLowHealth` once-per-battle
buff, the axes `farthest`, `nearest` (ranged) and `random` targets with the faction's `frost` helper.

## Assumption built on

- **Glass cannon**: armor / magic resist 8/5, 12/8, 18/12; attack speed 0.95 / 1.05 / 1.05.
  `tests/berserker.test.ts` keeps his armor under every other melee unit of his star and his attack
  speed above most of them. (Until the raider line left, the yardstick was the raider of each star.)
- **Numbers** (after the trims below): Hurled Axe 80 / 130 each / 320 each physical, chilled 20 / 35 /
  60 frost a second for 3s. Mana 75 for all three. Health 560 / 1150 / 2150, attack 60 / 92 / 150.
- **The Ulfhednar holds a greataxe** in his sprite and 3D look: bare chested with two hand axes he
  read as the Bearsark (`tests/sprites.test.ts`). Every unit of the line still wears the Northmen pelt.
- **The only Northmen line** since the raider line left: Northmen 2 needs a Bearsark and a Berserker
  together (6.5%, ok); the 4 and 6 tiers are unreachable and unmeasured again.
- **Looks**: KayKit Barbarian bodies, red cloth (hue 12) with frost accents; `debris: 'holy'` stands in
  for snow, as on the raiders.

## Code area

`src/content/characters/northmen/{bearsark,berserker,ulfhednar}.ts`, `src/content/characters/index.ts`,
`src/art/sprites/units/{bearsark,berserker,ulfhednar}.ts`, `src/art/sprites/index.ts`,
`tests/berserker.test.ts`, `tests/content.test.ts`.

## Requirements

- AC-1: the berserker line is common, Northmen, Blade, melee, dps, 1 to 3 stars, offered in runs.
- AC-2: each star has less armor than any other melee unit of its star, and faster attacks than most.
- AC-3: Hurled Axe, Berserk and Blood Rage work in battle (`tests/berserker.test.ts`).
- AC-4: `npm run stars` has no link of the line under the floor and no peer outlier; `npm run
  evolutions` all even; `npm run sim -- --runs 500` inside 25–40%.

## Ratify

Recorded with the character builder skill. Run `/architect northmen` to ratify it.
