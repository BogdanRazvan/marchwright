# 0044. The Northmen valkyrie line

**Date**: 2026-12-02
**Status**: Accepted (built 2026-12-02)

## Summary

The Northmen get a legendary line and their first front liner: Shieldmaiden, Valkyrie and Brynhild,
Vanguard class. Her signature is catching the fallen: the first ally that would die (two at 2 stars,
three at 3) is held at 1 health, lifted out of reach for a moment and set down beside her. Her ability
flies her to whichever ally is in the most danger. At 3 stars the allies she catches come back as
einherjar, with a frost shield and faster attacks. It gives the faction a protector, and with the
Northmen's even count rule, keeping a Northman alive keeps the bonus on.

## Context

The Northmen have nine units in three lines (Bearsark, Harpooner, Rune Carver), all Blades, Marksmen
or Mystics: no Vanguard, no protector, no legendary. You picked the Valkyrie over a Yeti (2026-12-02);
the Yeti idea is kept for a later Frost Giant tank line. New lines need real mechanics, not plain damage
or stat buffs (your standing rule). The character builder skill (`.agents/skills/character-builder`)
governs the files, tests and balance gate; the Dao line (spec 0028) is the worked legendary example.

## Requirements

**User stories**:
- As a player, I want a Northmen front liner who protects my carries, so Northmen teams can hold a line.
- As a player, I want a legendary worth building around: saving the right unit at the right moment.

**Acceptance criteria**:
- **AC-1**: Three units in `src/content/characters/northmen/`: `shieldmaiden` (1★, legendary, cost 4),
  `valkyrie` (2★, worth 8), `brynhild` (3★, worth 20, `lineEnds`). Northmen, class `vanguard`, styles
  `tank` then `support`, melee (range 1), offered like the Dao line (legendary odds, 1% from floor 8).
- **AC-2**: Catch (passive, every star): while she lives, the first 1 / 2 / 3 allies (not herself, not
  summons) that would die from any damage this fight (hits, damage over time, blows sent back) survive at 1
  health instead, are untargetable and act
  not for 1.5s ("lifted"), and are set down on the free cell nearest her. A unit is caught at most once
  per fight. Catches end with her death.
- **AC-3**: Active, Shieldmaiden: Shield Bash, enemies next to her must attack her for 2s, and she gains a
  shield.
- **AC-4**: Active, Valkyrie and Brynhild: Winged Descent, she leaps to the free cell next to the ally with
  the lowest health share (herself if none other is hurt), shields that ally and stuns the enemies next
  to it; Brynhild's stun also chills.
- **AC-5**: Brynhild's einherjar: an ally she catches gets a frost shield of a share of its max health and
  faster attacks for a few seconds when it is set down.
- **AC-6**: Looks: own figure per star (spear, round shield, winged helm growing into wings), mail and fur,
  no cape and no plate (spec 0035 faction looks); pixel sprites with new wing and winged helm parts.
- **AC-7**: Tests per passive and active (`tests/valkyrie.test.ts`); `npm run stars` and `npm run
  evolutions` show each star stepping up; `npm run sim -- --runs 500` and `npm run factions` before and
  after in `docs/PLAN.md`; `npm run check` passes.

## Character sheets

```
1. Shieldmaiden
Looks: young, braided fair hair, round wooden shield with an iron boss, short spear, a small winged
  helm, mail over a fur collar
Types: legendary, 1 star        Range: 1        Attack priority: nearest (default)
Turn speed: fast        Battle style: tank, support        Class: vanguard
Overall stats: high defense, low attack
Abilities: Passive Chooser of the Slain (catch 1). Active Shield Bash (taunt 2s, self shield).
Upgrades to: Valkyrie

2. Valkyrie
Looks: older, longer braids, larger winged helm, white feathered wings folded at the back, gilt mail
Types: legendary, 2 star        Range: 1        Turn speed: fast
Battle style: tank, support     Class: vanguard
Overall stats: high defense, normal attack
Abilities: Passive Chooser of the Slain (catch 2). Active Winged Descent (leap to the ally in most
  danger, shield it, stun next to it).
Upgrades to: Brynhild

3. Brynhild
Looks: crowned winged helm, spread white wings, silver hair, bright mail, spear with a frost-lit head
Types: legendary, 3 star        Range: 1        Turn speed: fast
Battle style: tank, support     Class: vanguard
Overall stats: very high defense, normal attack
Abilities: Passive Chooser of the Slain (catch 3) and Einherjar (caught allies: frost shield and faster
  attacks). Active Winged Descent (bigger shield, longer stun, chill).
Line ends.
```

## Decision

**Chosen option**: a Vanguard protector line whose passive is a new engine mechanic (the catch) and whose
ability reuses the effect system plus one new reposition effect (the leap).

## Rationale

You chose all four calls: Vanguard (the faction's missing role), 1/2/3 catches, einherjar at 3 stars,
the Shieldmaiden to Brynhild names, and the rescue leap over a backline dive (a tank that leaves the
front defeats its job). Catching at a death, rather than a flat heal or shield, is a real decision
point for the player (who stands where, who dies first) and works with the Northmen even count rule.

## Feature design

**Engine additions** (`src/core`, pure):
- **Data**: `PassiveDef` gains `catches?: Scalar` (1 / 2 / 3 by star) and `onCatch?: EffectStep[]`
  (Brynhild's einherjar; runs with the catcher as owner and the caught unit as `eventTarget`). Tooltip
  tokens read them (`{catches}`, and the `onCatch` steps like trigger steps); content validation checks
  both. Per fight `Unit` fields: `catchesLeft`, `caught` (once per fight), `liftedUntil`.
- **The hook**: in `Battle.damage`, after shields absorb and right after the death ward block (the ward
  goes first and keeps the catch for later), when the health loss would bring the target to 0 or less and
  a catcher is found: the loss is clamped to leave 1 health, the hit counts in `dmgTaken` in full (as the
  ward does), the catcher's `catchesLeft` drops by one, `caught` is set, `liftedUntil` = now + 1.5s, and a
  `caught` event is sent. `die()` is never reached, so no onDeath, no revive, no onKill for the attacker,
  no `unitDied`. Any other direct `die()` caller (grep `.die(`) skips the catch; recorded as such.
- **Who catches**: the living ally of the target (same team) with `catchesLeft` > 0 nearest the target
  (Chebyshev, ties by uid); never the target itself; never a summoned unit (`u.summoned`); a stunned or
  lifted catcher still catches. Enemy Valkyries catch for their side too.
- **Lifted** (new, not stealth): while `tick < liftedUntil` the unit takes no damage of any kind
  (`damage()` returns at once: hits, area effects, damage over time, overtime, blows sent back, and
  projectiles already in flight resolve to nothing, no on damaged procs, no mana); it is never a target
  (`canBeAttacked`, `hiddenFrom` and every `select` pool, area and row included, skip it); enemies
  targeting it drop it; it does not act, move, cast or gain mana; its damage over time and statuses pause
  (their end ticks shift by the lift's length). It counts as alive, so a battle never ends while one is
  lifted; the last unit of a side lands and fights on.
- **Landing**: when the lift ends, the unit moves to the free cell nearest the catcher (Chebyshev, ties by
  board order y then x), even if the catcher died meanwhile (her last cell then); none free: it stays on
  its own cell (kept reserved while lifted, so no unit can take it). Its target is cleared. Then
  `onCatch` runs on it. A `statusEnded` `lifted` event is sent.
- **`leap` effect**: the caster moves at once to the free cell next to its first target nearest the
  caster's cell (ties by board order), facing it; allowed while rooted. None free: no move. Emits
  `unitMoved` with `leap: true` (event type and view extended).
- **Winged Descent steps, in order**: `lowest` allies by health share excluding herself and lifted units,
  only allies below full health; none hurt: the leap is skipped and the shield goes on herself. Then leap,
  then the shield on that ally, then the stun (and at 3 stars the chill: the Northmen `chill` dot, 3s) on
  the enemies next to that ally (area around `previous`), from wherever she stands if the leap found no
  cell.
- **Shield Bash**: `taunt` on the enemies next to her (area radius 1, ranged ones included), then a
  shield on herself.
- **Einherjar**: `onCatch`: a buff `{ id: 'einherjar', durationSec: 4, stats: { pct: { attackSpeed: 40 } },
  stacking: 'refresh' }` and a shield of 30% of the target's max health for 4s.
- Events `caught` (catcher, unit) and `statusApplied` / `statusEnded` for `lifted`; the view draws the lift
  (the unit rises and fades to a glow, then lands beside her) and a wing flash on Winged Descent.

**Starting numbers** (tuned with `stars` and `evolutions` during the build; the Dao line's rarity ladder
is the target: 1★ legendary about -14%, 2★ about +112%, 3★ about +324% against the 2★ reference):
| | Shieldmaiden | Valkyrie | Brynhild |
|---|---|---|---|
| Health | 1300 | 3600 | 6200 |
| Armor / magic resist | 45 / 35 | 70 / 50 | 95 / 70 |
| Attack / speed | 65 / 0.75 | 160 / 0.8 | 260 / 0.8 |
| Mana | 70 | 70 | 70 |
| Catches | 1 | 2 | 3 |
| Lifted for | 1.5s | 1.5s | 1.5s |
| Active | taunt 2s, shield 350 | shield 600, stun 1s | shield 1000, stun 1.5s, chill 3s |
| Einherjar | | | shield 30% of max health, +40% attack speed 4s |

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| catch | which catcher | nearest living ally with `catches` left |
| catch | landing cell | free cell nearest the catcher when the lift ends |
| leap | target | `lowest` allies selector by health share (exists), herself if no other ally is hurt |
| leap | landing cell | free cell next to the target nearest the caster |
| einherjar | shield, speed | Brynhild's `onCatch` steps (shield effect, buff) |
| tooltips | every number | `{...}` tokens on the ability and passive data |

**Key invariants**: a unit is caught once per fight; a catch never happens after the catcher dies; a
lifted unit takes no damage and is never a target; a caught unit never fires death, revive or kill
effects; battles stay deterministic (no new dice, stable tie breaks).

**Critical test scenarios**:
- A lethal hit on an ally is caught: it lives at 1, is lifted 1.5s, lands next to her, verifies **AC-2**.
- Catches run out at 1 / 2 / 3; no catch after she dies; she can't catch herself, verifies **AC-2**.
- Shield Bash taunts the adjacent enemies and shields her, verifies **AC-3**.
- Winged Descent lands next to the most hurt ally, shields it, stuns its neighbours, verifies **AC-4**.
- Brynhild's caught ally gets the frost shield and attack speed, verifies **AC-5**.
- A warded unit (death ward) uses the ward first and keeps the catch; a caught unit fires no onDeath,
  revive or onKill; area spells, damage over time and arrows in flight don't touch a lifted unit; the
  battle doesn't end while a unit is lifted; landing with no free cell keeps its cell, verifies **AC-2**.
- Winged Descent with nobody hurt shields herself without leaping; with no free cell beside the target it
  shields and stuns from where she stands, verifies **AC-4**.

## Build plan

1. [ ] Engine: the catch (passive fields, `damage` hook, `lifted` status, landing), the `leap` effect,
   events, content validation, tests. Satisfies **AC-2**, **AC-4**.
2. [ ] The three character files with the sheet numbers, roster lists and counts, tooltips. **AC-1**,
   **AC-3**, **AC-4**, **AC-5**.
3. [ ] Looks: figures, sprites with wing and winged helm parts, the lift and wing flash in the view.
   **AC-6**.
4. [ ] Balance: `stars`, `evolutions`, `factions`, `sim` before and after. Pass: each star steps up over
   the last (`stars` floor), the rarity ladder lands within 15 points of the Dao line's (1★ about -14%,
   2★ +112%, 3★ +324%), and `sim` stays 25 to 40%. `docs/PLAN.md`; `npm run check`. **AC-7**.
   Bookkeeping: every roster count test (grep `'northmen'` and the class counts in `tests/`), the
   faction looks check (`tests/factionLooks.test.ts`: wings are not a cape), and the sprite and figure
   tests (`sprites`, `figures`).

## Consequences

- Northmen get a Vanguard, so Vanguard 2/4 and the Northmen even count rule can now be built together.
- The catch is new for every unit's death path; damage over time and reflect deaths are caught too, which
  the tests cover.
- A legendary appears only from floor 8 (1%), so most runs never see her; the bot rarely tests her. The
  legendary odds are global, so she now splits that 1% with the Dao Initiate.
- The Northmen reach 4 lines; their 4 and 6 tiers still can't be measured by `factions` until 6 lines.

## Follow-up

- [ ] The Frost Giant (Jötunn) tank line, the Yeti idea reshaped (2026-12-02).
