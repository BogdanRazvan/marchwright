# 0134. A shield on a shield adds half

**Date**: 2026-12-23
**Status**: Accepted

## Problem

One unit that shields its team is worth its cost. Several together were not: in 8v8 against units of the same cost
and role, four of them won 54% / 65% / 71% at 1★ / 2★ / 3★. Every shield piled onto the last in full. Runed Aegis
and Guardian's Oath were also about 0.2 above their tier, where the limit is 0.15.

## Decision

- **AC-1** A shield landing on a unit that still has one adds half of its amount, whoever cast either of them
  (`battle.shieldOnShieldMult`). This includes the shield made from overhealing. The older shield keeps its amount.
- **AC-2** The Vanguards' own share of the Vanguard bonus is exempt (`whole`): it is part of the same shield.
- **AC-3** Team shields at 3★ are about 10 to 20% smaller, since the rule alone left four of them at 61%. At 1★ they
  are about 10 to 20% bigger, since the rule alone dropped four of them to 43%.
  The King goes up instead (12% → 13%), as do both shields of Lantern Eater and Umbral Warden: theirs overlap.
- **AC-4** Guardian's Oath: 19% → 17%, adjacent allies 10% → 9%. Runed Aegis: 12% → 11%.
- **AC-5** Hovering a shield in a skill text, or the health bar of a picked unit, says the rule.

## Not chosen

- A flat cut to every team shield: it makes a single shielder weaker than its peers.
- A quarter instead of half: at 1★ four shielders fell to 35%.
