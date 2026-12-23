# 0133. Barrow skills stop blocking each other

**Date**: 2026-12-22
**Status**: Accepted (changes AC-5 and AC-13 of spec 0052 and Dig in spec 0050)

## Problem

In 400 fights per star with all nine Barrow lines, some skills often did nothing or undid each other:

- Dig and Grave Robber share one limit, so Dig did nothing in 66% / 25% / 16% of tries at 1★ / 2★ / 3★.
- About half of all Raise Champion casts destroyed a living champion, at 1★ mostly for a weaker one.
- Offering consumed a champion in 13% / 6% / 4% of its uses.

## Decision

- **AC-1 Dig at the limit.** His most hurt minion (lowest share of health) bursts for good: 50 / 90 / 120
  physical damage to enemies within 1 cell, credited to him. Then a fresh minion rises. The Ossuary Keeper does
  this for each minion over his limit, never with one the same Dig raised. Grave Robber still waits at the limit.
- **AC-2 Raise Champion** (replaced by Soul Chains, spec 0137)**.** A living champion stronger than every corpse (more stars, then higher cost) stays and
  heals fully. With an equal or stronger corpse he is replaced, as before. No corpse left: he heals too.
- **AC-3 Offering** never consumes a raised champion, whoever raised it.
- **AC-4 Balance.** The 1★ Necromancer's champion has 30% strength (was 50%), so 1★ teams stay as strong as before.

## Not chosen

- Lowering the 1★ skeleton bonus instead: it also hits small 1★ Barrow teams, which are already weak.
- Lowering the burst damage: at 0 damage 1★ lost only about 1 point.
