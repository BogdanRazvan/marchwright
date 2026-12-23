# 0135. Death Grip reaches him, Reassemble gets him up

**Date**: 2026-12-23
**Status**: Accepted (changes AC-1 and AC-4 of spec 0052)

## Problem

- Death Grip stopped at the first unit in the way: it moved the enemy in 24 to 29% of casts, by about 1.6 cells.
- Shambler, Ghoul and Ghast got up from the bone pile after only 5% / 9% / 16% of falls in mixed 8v8 teams.

## Decision

- **AC-1 Death Grip** drags the farthest enemy past anyone in the way, onto the free cell next to him that is nearest
  to it (`over` on `pull`). With no such cell free it pulls in a line, as before. Never over the siege wall, and never
  a unit that can't move. Damage and stun stay.
- **AC-2 Reassemble** takes 2s (was 4s), and the pile takes 5 / 6 / 7 hits (was 3 / 4 / 5). The Lich line's
  phylactery stays as it was.
