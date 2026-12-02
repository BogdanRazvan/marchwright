# 0049. The Northmen Fimbul line

**Date**: 2026-12-02
**Status**: In Progress

## Summary

The Northmen get a second legendary: Ice Priest, then Winter Lord, then Fimbul King, a Mystic who brings the
great winter. Every few seconds he chills the next row of enemies, from their front line to their back
(Fimbulwinter). His ability, Blizzard, chills a whole group. At 3 stars the winter turns lethal: any chilled
enemy his team hits below 20% health shatters and dies. With the Raider line (spec 0048) he makes frost the
Northmen's plan.

## Context

The character builder's faction rules (2026-12-02) give the Northmen raw damage and frost; with spec 0048
this brings them to 6 lines. Frost today is scattered (rune bursts, Brynhild's chill, a few items). You
chose the names, front to back rows, a team wide 3★ execute, and Blizzard.

## Requirements

**User stories**:
- As a player, I want a legendary that turns the whole enemy team cold, so my frost payoffs always have
  targets.
- As a player, I want a 3★ finisher worth building toward.

**Acceptance criteria**:
- **AC-1**: Three units in `src/content/characters/northmen/`: `ice_priest` (1★, legendary, `cost` 4),
  `winter_lord` (2★, `cost` 8), `fimbul_king` (3★, `cost` 20, `lineEnds`). Northmen, class `mystic`, styles
  `disabler` then `dps`, range 3, offered at the legendary odds; enemies may field them like any unit (every
  rule below mirrors for the enemy side).
- **AC-2**: Fimbulwinter (passive, an `onInterval` trigger): every 3s / 2.5s / 2s by star, first pulse one
  interval after the start, he chills the next row of living enemies. Rows are board rows (`y`, the axis
  the two sides face along), ordered from the enemies' front row (nearest his team's half of the board) to
  their back row, as the enemies stand at the pulse. He remembers the last row he chilled and takes the next row beyond it that
  holds a living enemy, wrapping to the front. Each enemy in that row gets a `winter` slow for 3s (magic
  damage over time, starting 20 / 35 / 60 a second, slow stats from `ELEMENTS.frost`). Lifted or untouchable
  enemies are skipped. It stops when he dies.
- **AC-3**: Blizzard (ability): the existing `area` effect (radius 1, a 3×3 square) centred on a new centre,
  `densest`: the enemy with the most enemies within 1 cell (Chebyshev, itself not counted; ties: nearest
  him, then uid). Magic damage to every enemy in it (starting 150 / 350 / 700, scales with ability power) and
  a `winter` for 4s.
- **AC-4**: Shatter execute (3★ only): while a Fimbul King lives, when a unit of his team deals damage to an
  enemy of his (causes `attack`, `ability`, `dot`, `shared`; never `overtime` or `reflect`) and the enemy is
  chilled, alive and below 15% health after the blow, it shatters: event `shattered { tick, uid, by }`, then
  `die()` once (killer = the hitter, so on kill effects fire). Checked after the damage lands; skipped when
  this same blow was stopped by a ward, a Valkyrie catch or a Paladin's last stand, or the enemy is
  untouchable. Never on bosses (`pool: 'boss'`) or statues (`hitsToBreak` units). Two Fimbul Kings don't
  stack.
- **AC-5**: "Chilled" is `chilled(u)` from spec 0048 (`frost`, `chill`, `winter`). Build spec 0048 first.
- **AC-6**: Looks: human kit, a staff, a fur pelt or a Northmen mark, rime white and ice blue, a crown of
  ice at 3★; a pixel sprite per star; distinct faces. A cold mist on each row as it is chilled; shards on a
  shatter.
- **AC-7**: Tooltips use `{...}` tokens only, including the intervals (rendered like "2.5s") and the 15%.
- **AC-8**: Balance: steps at least +100% (`npm run stars`), legendary band on the rarity ladder, peers
  within ±0.3, `sim`, `factions`, `evolutions` before and after in `docs/PLAN.md`.

## Options considered

### Option 1: Rows front to back (chosen)
**Pros**: readable; hits the enemies his melee allies fight first. **Cons**: a back line archer waits for
the winter to reach it.

### Option 2: The row with the most enemies
**Pros**: strongest pulse. **Cons**: hard to read; ignores who your Raiders are fighting.

## Decision

**Chosen option**: Option 1, with a team wide execute at 3★.

**Implementation skills**: `character-builder` (`.agents/skills/character-builder/`)

## Rationale

A creeping winter reads at a glance and feeds Shatter where the Northmen melee fight. The 3★ execute through
any ally's hit makes him the frost team's capstone rather than a solo damage dealer.

## Feature design

**Data model sketch**: Passive trigger `onInterval` (`intervalSec` by star) with a new effect
`winterPulse: { chill: Effect }`; battle unit field `winterLastRow` (null at start). New `area` centre
`densest`. Passive `shatterBelowPct?: number` (only on `fimbul_king`, 15, a percent). New event `shattered`,
handled by the 3D view (shards) and the battle report.

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Pulse | when | `winter.everySec` at his stars, from tick 0 |
| Pulse | which row | living enemies' distinct `y`, sorted by distance to his team's half, index `winterRow` mod count |
| Blizzard | centre | `densest` selector |
| Execute | threshold | `shatterBelowPct` on a living Fimbul King of the hitter's team |
| Chilled | yes or no | `chilled(u)` from spec 0048 |

**Key invariants**: one execute check per damage event, after the damage lands; the execute goes through
the normal death (ward, catch, last stand first); pulses use no randomness.

**Security model**: none.

**Critical test scenarios**:
- Rows: with enemies on two rows, the first pulse chills the front row only, the second the back row, the
  third the front again, verifies **AC-2**.
- Blizzard: centres on the cluster, chills everyone in it, verifies **AC-3**.
- Execute: an ally's hit leaving a chilled enemy at 10% kills it with a `shattered` event; an unchilled one
  at 10% lives; a 2★ Winter Lord never executes, verifies **AC-4**.

## Build plan

1. Engine: the winter pulse, `densest` selector, the 3★ execute and `shattered` event; tests, satisfies
   **AC-2**, **AC-3**, **AC-4**.
2. Content: three character files, tokens, registration, roster counts, satisfies **AC-1**, **AC-7**.
3. Art and view: looks, sprites, row mist and shatter shards, satisfies **AC-6**.
4. Balance: tools before and after, tune, record, satisfies **AC-8**.

## Consequences

**Positive**: frost becomes the Northmen plan; a 3★ worth chasing. **Negative**: an execute is swingy and
must not stack into instant wipes; watch in playtests. **Neutral**: builds on spec 0048's `chilled`.

## Assumptions to ratify

- Pulse every 3 / 2.5 / 2s, first at one interval; `winter` 3s at 20 / 35 / 60 dps; Blizzard 150 / 350 / 700
  and 4s: starting points, tuned.
- Execute at 15%, 3★ only, never on bosses or statues, through any of his team's hits while he lives.
- Built after spec 0048 (it defines `chilled`).
