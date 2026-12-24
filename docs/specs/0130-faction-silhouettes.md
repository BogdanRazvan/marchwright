# 0130: Faction silhouettes

Status: built (2026-12-21). Presentation only; `src/core` is untouched.

## Problem

Every faction shares the same sprite body. FACTION_LOOKS (spec 0035) keeps the palettes and gear
apart, but at board size a knight, a legionary and a chess pawn read as the same little person in a
different colour. The Chess Court has piece movement in the rules but no piece in its shape.

## Change

`src/art/sprites/kit/factions.ts` holds one signature piece per faction. The sprite engine
(`kit/humanoid.ts`) finds the unit's faction from its character file and adds the piece to every
frame, except death:

- `body` over the chest and shoulders,
- `head` over the head,
- `headBack` behind the head but over the torso,
- `back` behind the whole figure,
- `legs` instead of the legs,
- `base` under the feet.

The `~ ! ? =` sprite keys use the faction's own ramp, so a signature stays in the unit's palette.
The sprite's `kit` now reports its `faction` and `silhouette`.

The factions:

| Faction           | Signature                        |
| ----------------- | -------------------------------- |
| Templars          | white badge with a crimson cross |
| Eastern Empire    | wide red obi                     |
| Northmen          | shaggy fur mantle                |
| Barrow Host       | bare ribcage                     |
| Elves             | pointed leaf mantle              |
| Deepforge Dwarves | brass belt and buckle            |
| Sun Sultanate     | turquoise shoulder sash          |
| Witch Coven       | ragged violet shawl with bones   |
| Legion            | red pteruges                     |
| Orc Warbands      | bone pauldron                    |
| Grand Carnival    | harlequin ruff                   |
| Moonbound         | wolf pelt hood                   |
| Dragon Cult       | dragon wings                     |
| Mirror Order      | mirror halo                      |
| Living Library    | book pack                        |
| Hourglass Monks   | hourglass badge                  |
| Chess Court       | carved column leg                |
| Dreamwalkers      | moon nightcap                    |
| Bramble Pact      | thorn spurs                      |
| Unlit             | candle at the shoulder           |

The Chess Court's column replaces the leg cycle in every pose, so its pieces slide rather than
walk. The column is turned like a real piece: a cap, a fluted shaft, a gold ring and a flared foot
that stands on the ground. There is no separate plinth.

### The Chess Court's heads

A column alone did not make a pawn a pawn. Each Chess Court face wears a helmet shaped as the piece
it plays (`src/art/sprites/units/chess.ts`), so the six shapes read at a glance:

| Piece  | Helm                                                                    |
| ------ | ----------------------------------------------------------------------- |
| Pawn   | a carved ball; plumed at 2 stars, bolted in iron at 3                   |
| Rook   | three square battlements; double at 2 stars, a four-merlon keep at 3    |
| Knight | a horse head: two ears, a muzzle to the front, a dark mane to the back   |
| Bishop | a pointed mitre with a gold ball at the tip and a slit cut in it        |
| Queen  | a crown of points, with a ball at 2 stars and jewels at 3               |
| King   | a crown with a cross above it, gold points and jewels as stars rise     |

Helm stone comes from the unit's `headwear` ramp: ivory, ebony or gold. The gold keys `Y Z` add
finials, bridles and jewels. Every face keeps skin (`k l m`), eyes (`K O`) and a shadowed mouth, so
the piece reads as a living character under its helm.

## Verify

- `tests/factionSilhouettes.test.ts`: every faction has a unique signature, every drawn unit reports
  its faction, its idle frames show its own signature part, and no unit shows another faction's.
- `tests/factionLooks.test.ts` still passes: palettes, gear and faction marks are unchanged.
- `npm run sprites` regenerates the preview sheets in `docs/sprites/`.
- `npm run check` passes.
