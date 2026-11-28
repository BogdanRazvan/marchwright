# 0004. Templars rework: twelve new characters

**Date**: 2026-11-28
**Status**: Accepted

## Summary

The 28 current templar characters are replaced by four three-star lines: Squire → Marshal → Crusader,
Foot Archer → Longbowmen → Crossbowmen (common), Scout → Knight → Knight Brother and Monk → Priest →
Cardinal (rare). Their abilities need a handful of new engine mechanics, added as general effects so other
factions can use them. Their looks use the existing KayKit models; gear the repo lacks (horses, bows, a
mace, a spear, a lance, robes) uses the closest stand-in until new assets are approved. Decided in an
unattended (`--auto`) run: every decision is **Assumed**.

## Requirements

- **AC-1**: The old templar files (all but the act 1 boss `ashen_marshal`) are gone; the twelve new ones exist,
  each upgrading into the next of its line with one option; lines end at 3 stars. Act 1 pools and tests use
  the new ids.
- **AC-2**: Each character's role, range, rarity, stars, turn speed and stats follow its description
  (words mapped to numbers against the other factions' same role and stars; turn speed normal 480, slow
  336, very slow 264, fast 624 degrees per second).
- **AC-3**: New mechanics, each tested:
  - area targets can be orthogonal (`shape: 'cross'`) and capped (`max`);
  - a `row` target: the allies in the row of the most hurt ally in reach, up to `max`;
  - `split` amounts divide an effect between a step's targets;
  - a shield's `onBreak` steps run when damage breaks it;
  - a `block` effect: the next N basic attacks deal nothing;
  - `onDamaged` can be limited to melee attackers (`fromMelee`);
  - knockback can stun instead when the target can't be pushed (`stunIfBlocked`);
  - `hot` heals over time;
  - dots can stack per application (`stacks`, `maxStacks`);
  - stat `damageTakenFromOthers`: damage from attacks and abilities not from the unit's own target is
    multiplied by it;
  - per character attack priority (`targeting`): `nearest` (spec 0003, default), `farthestInReach`,
    `rangedFirst`, `allies` (attacks heal allies; melee allies in reach first; taunts don't apply).
- **AC-4**: The abilities match the descriptions (see the character files).
- **AC-5**: Looks: closest existing body and gear; every stand-in is listed (below) for assets to replace.
- **AC-6**: `npm run check` and `npm run build` pass; `npm run factions -- --trait templars` and
  `npm run sim -- --runs 300` are reported.

## Decision

**Assumed**:

- Squire upgrades to Marshal (the description says Knight, but Marshal is its line), Knight to Knight Brother.
- The act 1 boss stays until a new boss exists; it keeps its own ability.
- Roles: Squire line tank, Archer line marksman, Scout line fighter, Monk line caster (a line keeps one role).
- New ids: `squire`, `marshal`, `crusader`, `foot_archer`, `longbowmen`, `crossbowmen`, `scout`, `knight`,
  `knight_brother`, `monk`, `priest`, `cardinal`. Old saves holding removed templars fall back to a new run.
- Passive-only characters (Squire, Scout) have no mana and cast nothing; their tooltip shows only the passive.
- "Taunt" implements "forces the attacked enemy to attack him".
- The Cardinal's "extra 5% magic resist" is +5 magic resist; his row is the one holding the most hurt ally in
  reach.
- The top of a line that stops before 4 stars is marked `lineEnds: true`; any other unit below 4 stars
  without an upgrade is a content error.
- Each aura has its own buff id, so a Squire and a Marshal beside one ally both count (25 + 15 armor); two
  of the same aura don't add up.
- A blocked attack is a `damage` event with `blocked: true` (no absorb), shown as a guard; a `block` status
  shows while blocks remain.
- Healers prefer hurt allies (melee first), leave a full-health ally when another in reach is hurt, and
  their heal swings fire no attack procs. A `rangedFirst` unit that can't reach its prey fights whoever is
  in the way. Damage from others is reduced only while the unit has a target.
- Stand-ins until assets are approved: no horses (Scout, Knight, Knight Brother stand on foot); a staff for
  the spear and lance; a one-handed axe for the mace; crossbows for bows; Mage and hooded Rogue bodies,
  recoloured, for monk and priest robes. (Spec 0005 added the horse, the bows and the spear.)

## Build plan

1. [x] Engine mechanics with tests, satisfies **AC-3**
2. [x] Character files, index, act 1, validation for 3 star lines, tests, satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**
3. [x] Balance check and docs, satisfies **AC-6**

## Consequences

- Templars lose their 4 star units; the faction's power budget is checked with `npm run factions`.
- The new effects are general: other factions can use them.

## Follow-up: assets to approve (horse, bows and spear added by spec 0005)

All CC0 unless noted; check each pack's contents after download.

- **Horse** (Scout, Knight, Knight Brother): Quaternius "Horse" / "White Horse", animated, glTF
  (poly.pizza/m/qvTrSG9pZF, poly.pizza/m/bEdE4rmZy9). No KayKit horse exists. Needs a riding pose.
- **Bow, spear** (Archer line, Scout): KayKit Fantasy Weapons Bits (kaylousberg.itch.io/fantasy-weapons-bits),
  same style and atlas, props attach to the hand bones; or the KayKit Adventurers 2.0 Ranger's bow.
- **Mace, lance**: not confirmed in KayKit; check Fantasy Weapons Bits (hammers listed) or scale a spear.
- **Monk / priest / cardinal**: KayKit Series 6 "The Cleric" (paid, same rig), or recolour the Adventurers
  Extra Druid or Mage.
