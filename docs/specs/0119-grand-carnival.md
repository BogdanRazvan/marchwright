# 0119. The Grand Carnival, a circus that plays to the crowd

**Date**: 2026-12-14
**Status**: Accepted (the user approved the six lines on 2026-12-13 and asked for the build while away;
every judgment call below is marked Assumed)

## Summary

An eleventh faction: the Grand Carnival, six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary) of
jugglers, strongmen, acrobats, fire eaters, a lion tamer and a ringmaster. Their trait is Applause: every
dodge, stun and critical hit a performer lands fills the crowd's meter, and when it is full every performer
gets an encore (a full mana bar, so they cast again). The trait works at 2 or more and again at 5 or more,
a pair of counts no other faction uses.

## Context

The ten factions and their bonuses: Templars (armor and resist), Eastern Dynasty (attack speed, dodge),
Barrow (the dead rise), Northmen (chill), Elves (marked prey), Dwarves (a cannon), Sun Sultanate (a blinding
sandstorm), Coven (hex), Legion (shield wall), Orcs (rage on every death). No trait feeds on what the team
does well (dodges, stuns, crits) or hands out mana. Shapes in use: 2/4, exactly 3/6, 3/7, exactly 2/4/6,
3/5, 4, exactly 1/3/5, exactly 4, 2/6.

## Requirements

**User stories**:
- As a player, I want a faction that rewards flashy play (dodges, stuns, crits) with more casts, so that a
  team built around tricks feels different from raw stats.
- As a player, I want to see the crowd's meter fill, so that I know an encore is coming.

**Acceptance criteria**:
- **AC-1**: The Carnival trait applies at 2 to 4 distinct Carnival unit ids (tier 1) and at 5 or more
  (tier 2); summons don't count.
- **AC-2**: While active, each dodge by a Carnival unit, each stun a Carnival unit (or its summon) puts on an
  enemy, and each critical hit a Carnival unit lands adds 1 to its team's crowd meter. At the tier's
  `need` (5 at both tiers) the meter empties and every living Carnival unit of the team gets an
  encore: its mana fills. Performers also dodge and crit 8% more.
- **AC-3**: Each encore shows on every performer it reaches (an `encore` status), and the meter's count
  is reported as it fills (an `applause` status with the count).
- **AC-4**: The six lines below work as written in a battle, each star keeping its earlier twists
  (`tests/circus.test.ts`).
- **AC-5**: Each unit has its own figure and sprite with the Carnival mark and none of another faction's.
- **AC-6**: All six lines are in the run pool, unlocked, and evolve to 3 stars.
- **AC-7**: Both tiers inside their bands in `npm run factions` (at least, 3 to 5.5% per slot).
- **AC-8**: No Carnival unit beyond ±0.25 of its cost peers, every star step up, no rarity break, bot win
  rate near today's (act 1 about 50%, whole run 18 to 23%).
- **AC-9**: Every number in a tooltip comes from a `{...}` token.
- **AC-10**: Both sides can be Carnival; each side has its own meter.

## Options considered

### Option 1: A team meter in the battle, fed at the dodge, crit and stun sites (chosen)

`applause: { need }` on the trait tier. The battle keeps one meter per team and adds to it where a dodge,
a crit or a stun already happens.

**Pros**: exact, no event bookkeeping; one small rule like the Coven's hex.
**Cons**: three call sites to keep in step.

### Option 2: Triggers (`onDodge`, a new `onCrit`, a new `onStun`) on every member with a stacking buff

**Pros**: reuses the trigger system.
**Cons**: a team meter is not a unit's buff; each member would count alone, so the encore would not be
shared.

## Decision

**Chosen option**: Option 1.

**Implementation skills**: `faction-builder` · `character-builder`

## Feature design

| Thing | Where | Fields |
|---|---|---|
| Applause rule | `TraitThreshold.applause` (`src/core/defs.ts`) | `need`: meter size |
| Meter | `simulate.ts`, `applauseRule` and `applause` per team | added at dodge, crit, stun; encore at `need` |
| Exchange | new effect `exchange` | the target (an enemy) trades cells with the owner's front-most ally |
| Carnival trait | `traits.ts`, id `circus`, `kind: 'faction'` | 2+ (need 5), 5+ (need 5), dodge and crit stats |
| Units | `src/content/characters/circus/*.ts` × 18, plus 3 summons | `faction: 'circus'` |

### The roster

Each star keeps its line's skill and passive and adds the twist shown.

| Line (rarity, class) | 1★ | 2★ | 3★ |
|---|---|---|---|
| Juggler (common, marksman) | **Knife Cascade**: a knife at the target that bounces to the enemy nearest it. **Stray Knife**: every 4th throw also flies at a random enemy anywhere. Crits more often. | **Knife Juggler**: the knife bounces to 2 more. | **Master of Blades**: bounces to 3 more; every 3rd throw strays. |
| Strongman (common, vanguard) | **Human Cannonball**: throws his target 3 cells back; if it lands on another enemy, both take damage and are stunned. **Look at Me!**: every 6s he taunts the enemies next to him. | **Iron Strongman**: the throw also shields him. | **Titan of the Ring**: throws every enemy next to him at once. |
| Acrobat (rare, blade) | **Somersault**: flips onto the enemy farthest away, can't be hit for a moment, and strikes. **Riposte**: dodges often; each dodge strikes back at once. | **Trapeze Artist**: flips on to one more enemy after landing. | **Flying Star**: two more flips, each landing stuns. |
| Fire Eater (rare, mystic) | **Fire Breath**: a line of fire through the target: magic damage and burn that leaps to the burning enemy's neighbours when it dies. **Hot Coals**: his attacks burn. | **Flamebreather**: the breath knocks enemies in it back a cell. | **Inferno Showman**: the breath also lights every enemy next to him. |
| Lion Tamer (unique, mystic) | **Whip Crack**: his lion pounces on his target, mauls and stuns it. **Into the Ring**: brings a lion to the fight. | **Beast Tamer**: a great lion. | **Master of Beasts**: a great lion and a bear, both pounce. |
| Ringmaster (legendary, mystic) | **Change of Act**: the enemy farthest back trades places with his front-most fighter and is stunned on arrival. **Encore**: every 3rd skill his team casts, the caster gets mana back. | **Grand Ringmaster**: the fighter sent across gets a shield. | **Master of Ceremonies**: the enemies around the arrival are stunned too; Encore every 2nd skill. |

**Look**: striped tents' red and cream, gold braid, painted faces. Faction mark (`FACTION_LOOKS`): a
**diamond-checked harlequin garb** (red and cream) plus a **top hat or jester cap** at the top of the line.
Colour: carnival red with cream and gold.

**Critical test scenarios**: 1 Carnival unit gives no meter, 2 and 5 give need 5 (AC-1); a
dodge, a crit and a stun each add 1, and the meter at `need` fills every performer's mana and empties
(AC-2); both sides keep their own meter (AC-10); every skill and twist (AC-4); exchange trades the two
cells and skips bosses.

## Build plan

1. Core: `applause` rule, the meter at dodge, crit and stun, `exchange`. **AC-2**, **AC-3**, **AC-10**.
2. Content: the `circus` trait, colour, emblem, `FACTION_HUE`, `FACTION_LOOKS`. **AC-1**.
3. The six lines, summons, sprites, spell signs. **AC-4** to **AC-6**, **AC-9**.
4. Balance: `factions`, `power`, `stars`, `evolutions`, `sim`; before and after in `docs/PLAN.md`.
   **AC-7**, **AC-8**.
5. `npm run check` green.

## Consequences

**Positive**: a faction that turns other stats (dodge, crit, stuns) into casts; dodge and crit items gain a
home.
**Negative / tradeoffs**: an eleventh faction thins each run's pool further (spec 0032 keeps 4 to 5 per
run); mana refills make cast-heavy units swingy.
**Neutral**: traits count distinct ids, so a 1★ and a 2★ of one line count as two.

## Follow-up

- [ ] Assumed: trait shape 2+ and 5+ (atLeast). The meter alone measured 0% a slot at tier 1, so both tiers
  also give performers dodge and crit; tuned with `factions` to need 5 and +8%/+8% at both tiers (3.1% and 5.5% a slot). Five performers
  fill the meter faster, which is the whole 5+ step: any extra (need 4, +1% crit) measured over the band,
  and only the active tier applies, so a 5+ tier with smaller stats would read as a loss.
- [ ] Assumed: the encore reaches Carnival units only (not the whole team), summons included.
- [ ] Assumed: a stun counts once per stun effect that lands on an enemy (a longer stun that replaces a
  shorter one counts; one that changes nothing does not); a blocked or missed attack is not a dodge.
- [ ] Assumed: faction id `circus`, display name "The Grand Carnival", colour carnival red.
- [ ] Assumed: Change of Act's "front-most fighter" is the owner's ally (not the owner) nearest any enemy,
  ties by unit id; bosses and statues don't move.
- [ ] Assumed: Encore gives the caster a flat amount of mana (no mana-percent amount exists).
- [ ] Assumed: Fire Breath's "explosion" on death is the burn leaping to the dead enemy's neighbours (the
  existing `burst` ailment rule), not a separate blast.
- [ ] Assumed: unit stats come from cost peers at build time (costs 1/4/12 common, 2/6/16 rare, 3/6/16
  unique, 4/8/20 legendary).
- [ ] Assumed: the lion, great lion and bear sprites are recoloured boars (`boar()` in `elf_beasts.ts`), as
  no cat or bear sprite exists.
- [ ] Assumed: weapons other factions own (Empire's daggers, wands, sumo build) are swapped: bare hands for
  jugglers, strongmen and fire eaters, swords for acrobats, spear (staff at 2★) for tamers, staff for
  ringmasters.
- [ ] Assumed: the 2★ and 3★ Ringmaster shield goes to allies around the newcomer; the 3★ also stuns enemies
  around it.
- [ ] Assumed: the 2★ and 3★ Fire Breath knockback is 1 cell.
- [ ] Assumed: the Ringmaster line steps were opened by lowering the 1★ and 2★ (1200/62 and 2150/102 health and
  attack) after `stars` flagged the 3★ at +76% over the 2★, under the floor.
- [ ] Skipped: `npm run match-model` (its file holds someone else's uncommitted edits).
