# 0136. Stolen Strength (Barrow Wight)

**Date**: 2026-12-23
**Status**: Accepted (replaces Drain, spec 0050, and changes Chill Touch)

## Problem

Barrow Wight, Grave Wight and Wight Lord: Drain was worth 0 to 1 points of team wins in mixed 8v8, Chill Touch 1 to 4.

## Decision

- **AC-1 Stolen Strength** replaces Drain: the attack damage his Chill Touch takes from an enemy becomes his until
  combat ends. Every cast adds its own theft; one on an enemy he already weakened takes the full amount again.
- **AC-2 Chill Touch** weakens by 30% for 3s (was 20%) and hits for 45 / 90 / 170 (was 90 / 180 / 340). It costs 40
  mana (was 70) and he starts with 20 (was 0): he falls early, so he has to steal soon and often.
- **AC-3** Health 700 / 1760 / 3900 (was 750 / 1870 / 4140) pays for it.

## Not chosen

- Strength for 3s or 6s, as first proposed: worth nothing measurable.
- The old mana cost with an early first cast: the gain came from the cast, not from the theft.
