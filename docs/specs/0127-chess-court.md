# 0127. The Chess Court, who move as their pieces

**Date**: 2026-12-15
**Status**: Accepted (the user asked for the Chess Court from the 20-faction ideas page on 2026-12-14, and the
build ran unattended; every judgment call below is marked Assumed)

## Summary

An eighteenth faction: the Chess Court, six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary): pawns,
rooks, knights, bishops, queens and princes. Members move as their chess pieces: a knight leaps in an L over
anyone, bishops slide on diagonals, rooks on lines, queens both. Their hits "capture": the first hit of a fight,
the first after any move and every third hit deal much more damage, and at four members they also stun. At six,
the court fights for its king: every member is stronger until the last king piece falls. Blurb: "The board was
theirs before it was a battlefield."

## Context

The engine walks units one cell a step toward a target. A piece move is offered in the same slot: a member whose
piece can reach a cell much nearer its goal than a normal step (by at least 2 cells of need, a pawn by any) takes
that move instead, in the time of one step. Siege, tunnel, charge and king units never take piece moves, so the
existing movement rules for those stay as they were.

## Requirements

**Acceptance criteria**:

- **AC-1**: The `chess` trait applies at 2 to 3 members (tier 1), 4 to 5 (tier 2) and 6 (tier 3), distinct unit ids.
- **AC-2**: A member with a piece (`PassiveDef.piece.kind`) moves as that piece when the move beats a normal step
  (knight: the eight L jumps over anyone; bishop: diagonals; rook: lines; queen: both; pawn: one cell forward).
- **AC-3**: Captures: a member's first hit, its first hit after any move and every third hit deal `capturePct`%
  more damage; with `checkStunSec` (tier 2 and 3) the capture also stuns.
- **AC-4**: At tier 3, members have `royalPct`% more health and attack damage until the team's last king piece
  falls; a team that fielded no king keeps it.
- **AC-5**: A pawn with `promotePct` that reaches the enemy back row becomes a queen piece and gains that much
  health and attack damage (the Pawn line's passive, with or without the trait).
- **AC-6**: A king piece with `noAttack` never attacks and never walks at an enemy; it still casts and its aura still
  works. It holds its square while an ally is within `keepWithin` cells, else walks to the nearest one. Its panels list
  no attack stats and the Library offers no attack animation.
- **AC-7**: The `diagonals` target kind picks the units on both diagonals through the owner's current target.
- **AC-8**: Each line's active and passive works in battle (`tests/chessCourt.test.ts`).
- **AC-9**: 18 sprites in carved ivory or ebony (`FACTION_LOOKS`), none of another faction's marks; no two read as
  the same figure.
- **AC-10**: Balance: trait tiers inside their bands, every unit within ±0.25 of its cost peers, every star step
  over the floor, no rarity breaks, whole-run win rate not lower (`factions`, `power`, `stars`, `evolutions`, `sim`).

## The lines

| Line                                         | Class, rarity                 | Active                                                                                                | Passive                                                                                                    |
| -------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Pawn → Veteran Pawn → Iron Pawn              | blade, common, melee          | Pawn Thrust: 150/170/210% on the target and the one behind it                                         | Promotion: on the enemy back row, becomes a queen piece, +40/45/50% health and attack damage               |
| Rook → Tower → Castle                        | vanguard, common, melee       | Castling: swaps with the most hurt ally, a 14/17/20% shield for 4s, taunts the enemies by it 1.5/1.75/2s | Battering Ram: every third hit knocks the target back a cell                                         |
| Court Knight → Knight Errant → Black Knight  | blade, rare, melee            | Fork: leaps beside the farthest enemy, 140/160/200% to every enemy next to it                         | Capture and Ride: a kill gives 35/40/50 mana                                                               |
| Bishop → Archbishop → Cardinal of Squares    | mystic support, rare, range 3 | Diagonal: 130/150/190% magic to enemies on the target's diagonals, heals allies on them 10/12/15%     | Benediction: each cast shields the lowest ally 8/10/12% for 4s                                             |
| Queen's Guard → Queen's Hand → The Queen     | blade, unique, melee          | Royal Charge: 110/130/160% along a line, dashes in, 170/200/260% on the target                        | Gambit: when an ally falls, +15/18/22% attack damage and +10/12/15% attack speed, up to 3 times            |
| Prince → Regent → The King                   | vanguard support, legendary   | Royal Decree: every ally gets a shield and more attack speed for 5s                                   | Royal Presence: never attacks, regains mana; allies within 2 cells deal more damage                        |

Numbers above are the first draft; `docs/PLAN.md` has the tuned ones.

## Assumed (to ratify)

- **Assumed**: tiers at 2, 4 and 6, so a small court already moves as pieces.
- **Assumed**: "captures deal bonus damage" counts a member's first hit, its first hit after any move and every
  third hit as captures. Only the first hit after a move measured at +1% for the trait, as melee units move once
  and then stand.
- **Assumed**: "check" is a short stun on a capture (0.35s) at four members, not a forced retreat.
- **Assumed**: a piece move takes the time of one step and is only taken when it beats a normal step by at least
  two cells; otherwise a knight would hop around a target it could walk to.
- **Assumed**: promotion is the Pawn line's own passive and works without the trait.
- **Assumed**: the King line never attacks ("never strikes a blow") but regains mana on its own, so it still casts.
- **Assumed**: "fight harder while the king lives" is +5% health and attack damage at six, lost when the team's last
  king piece falls; a court with no king keeps it.
- **Assumed**: rarities: the Pawn and the Rook common, the Knight and the Bishop rare, the Queen unique, the Prince
  legendary.
- **Assumed**: the knight line's ids start `court_knight`, and its first form is called the Court Knight, as
  `knight` and "Knight" belong to the Templars.
- **Assumed**: the sprites wear chess ivory or ebony with walnut leather; no hammers, kite shields, wands or
  crossbows, as those are other factions' marks. Rooks carry a sword, a great sword and a great axe.

## Engine additions

`PieceKind`, `PassiveDef.piece` (`kind`, `promotePct`, `noAttack`), `TraitThreshold.chess` (`capturePct`,
`checkStunSec`, `royalPct`), the `diagonals` target kind, `Unit.piece` and `Unit.capture`, `PendingHit.capture`,
and on the battle `chess` with `armChess`, `pieceMove`, `isMember`, `promote` and `kingFell`.

## Follow-up

- A board-square tint under the court's units would sell the theme better than movement alone.
- The battle report could count captures and promotions.
