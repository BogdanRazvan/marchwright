# 0046. The Templar paladin line

**Date**: 2026-12-02
**Status**: In Progress

## Summary

The Templars get their legendary: Oathsworn, then Paladin, then Holy Champion. He takes part of the
damage aimed at allies standing next to him onto himself (Martyr's Oath). Once a fight, at low health,
he becomes untouchable for a moment and then heals the allies beside him with part of everything he took
for them. His ability, Judgement, hits harder the more he has protected. Put your carry next to him.

## Context

Templars have no legendary and the lowest power ceiling of the three factions (2026-12-02 review). Their
plate identity wants a protector who is also a holy warrior. The Northmen Shieldmaiden (spec 0044)
saves allies from death by catching them; the Paladin must protect differently, before the danger: by
sharing the damage, which makes his own plate count for his allies.

You chose the names (Oathsworn, Paladin, Holy Champion), the last stand at 30% health, and Judgement,
and left the share numbers to balance. The character builder skill governs the files, tests and balance
gate; the Dao and Valkyrie lines (specs 0028, 0044) are the legendary examples.

## Requirements

**User stories**:
- As a player, I want a Templar legendary that makes positioning around him matter.
- As a player, I want the protector to turn what he absorbed into payback and healing.

**Acceptance criteria**:
- **AC-1**: Three units in `src/content/characters/templars/`: `oathsworn` (1★, legendary, `cost` 4),
  `paladin` (2★, `cost` 8), `holy_champion` (3★, `cost` 20, `lineEnds`). `cost` is the one value used
  for price, worth and enemy budgets. Templars, class `vanguard`, styles `tank` then `support`, melee,
  offered at the legendary odds; enemies may field him.
- **AC-2**: Martyr's Oath (passive): when an ally within 1 cell of him (Chebyshev, from his cell; not
  himself, not summons, not another Paladin of this line) takes damage from an enemy (a hit, an
  ability, damage over time), a share of it (starting 20% / 30% / 40% by star, tuned by the tools) is
  split off after dodge, block and the damage roll and crit, and before the ally's own armor,
  resistance and flat reductions. The ally's part goes through the ally's defences; his part goes
  through his own armor and resistance as the same damage type (true damage ignores both). His part
  cannot crit and cannot be dodged. He shares while stunned or rooted, not while dead, lifted or
  untouchable. Overtime, damage reflected back (thorns, `reflectBlocked`), item or trait damage, damage
  from his own team, and damage already shared are never shared.
- **AC-2b**: His part is dealt with cause `shared`: it gives him mana, fires his own on damage effects
  once, is never reflected or shared again, and counts as dealt by the original attacker (meters credit
  the attacker with both parts).
- **AC-3**: He keeps a running total, this fight, of the health he actually lost through the oath (after
  his shields), capped at a value in `config` so Judgement cannot grow without limit.
- **AC-4**: Last stand, once a fight: the first time his health falls to 30% or below (a lethal hit
  leaves him at 1 health and triggers it; order is ward, then last stand, then a Valkyrie catch), he
  becomes untouchable for 2s: he keeps acting and can still be targeted, but takes no damage and no
  stun, root, pull, push or taunt, and his damage over time pauses. The oath pauses. When it ends, if he
  is alive and not lifted, every ally within 1 cell (not himself, not lifted, not summons) is healed
  through the normal heal rules by a share of his running total (starting 30% / 40% / 50% by star, each
  ally the full amount).
- **AC-5**: Judgement (mana ability): magic damage to his current target equal to a base amount plus a
  share of his running total (starting 50% / 75% / 100% by star); the tooltip shows the share with a
  `{...}` token.
- **AC-6**: The share never moves damage that would land on a lifted (spec 0044) or dead ally; if he is
  lifted or untouchable, he shares nothing.
- **AC-7**: Looks: human kit (Knight body, bright steel plate, a kite or badge shield: the Templar marks),
  a cape from 2★, gilded metal at 3★, a halo of light around him while untouchable; a pixel sprite per
  star (humanoid kit, plate build); each star its own face and silhouette.
- **AC-8**: Tooltips use `{...}` tokens only, including the share and heal percentages.
- **AC-9**: Balance: each star steps over the last by at least +100% (`npm run stars`), the line sits in
  the legendary band of the rarity ladder, and `sim`, `factions`, `evolutions` are run before and after
  and recorded in `docs/PLAN.md`.

## Options considered

### Option 1: Share before mitigation (chosen)
The share is taken off the raw damage; the ally's part goes through the ally's armor, his part through
his. **Pros**: his plate genuinely protects the ally; easy to explain. **Cons**: against magic his lower
resistance can make the shared part hurt more.

### Option 2: Share after the ally's mitigation
The ally's final damage is split. **Pros**: simplest. **Cons**: his armor does nothing for the shared
part, so a tank protects no better than anyone.

### Option 3: Full redirect of a few hits
He takes the whole of the first N hits on adjacent allies. **Pros**: punchy. **Cons**: close to the
Bhikkhu's and Thera's blocks; spiky.

## Decision

**Chosen option**: Option 1: share before mitigation.

**Implementation skills**: `character-builder` (`.agents/skills/character-builder/`)

## Rationale

Sharing before mitigation is the only version where a plated protector is better at protecting than a
glass one, which is the whole fantasy. The running total ties the three parts together: the more he
shares, the bigger his last stand heal and his Judgement, so a Paladin who is placed well gets stronger
through the fight. The share stays within 1 cell so where you put him is the decision, and it is the
gap between him and the Shieldmaiden, who saves anyone from death at any distance.

## Feature design

**Data model sketch**:
- `CharacterDef` × 3 (content data). Passive gains `oath?: { share: Scalar; radius: number;
  lastStand: { atPct: number; durationSec: Scalar; healShare: Scalar } }`.
- New `Amount` source for Judgement: `absorbed` (a share of the unit's running total).
- Battle unit fields: `absorbed` (running total), `lastStandUsed`. One shared `untouchableUntil`
  mechanism serves both this and the Valkyrie's lift (spec 0044); the lift adds "out of reach and idle"
  on top, so `damage()`, `select()` and `hiddenFrom` check one thing, not two.
- New status `untouchable` (events `statusApplied` / `statusEnded`), drawn as a halo in `fx3d.ts`.
- New `DamageCause` `shared`; the cap on the running total in `config.ts`.
- `damage` events gain `shared?: true` on the part dealt to him, so the meter and report can show it.

**State transitions**: Paladin: normal → untouchable (once, at 30%) → normal.

**API surface** (engine functions):
| Function | Inputs | Output | Errors |
|---|---|---|---|
| `oathFor(target)` | the ally hit | the nearest living Paladin within radius not lifted or untouchable, ties by uid | none |
| `damage(...)` | raw amount | splits off the share before mitigation, deals both parts | none |

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Share | amount moved | raw damage × `oath.share` at his stars |
| Running total | damage he took via the oath | sum of his mitigated shared parts |
| Last stand heal | per ally | running total × `healShare` |
| Judgement | damage | base `Amount` + running total × share |
| Two Paladins next to one ally | which one shares | the nearest, ties by uid |

**Key invariants**:
- The ally's part plus his part equals the rolled raw damage (split after the roll).
- Paladins are cached once per battle, so the oath check stays cheap in `damage()`.
- A shared part is never shared again, sent back, or caught by an item that procs on taking damage
  twice.
- Last stand happens at most once a fight.
- `src/core` stays pure and deterministic.

**Security model**: none (single player).

**Critical test scenarios**:
- Happy path: an ally next to him hit for 100 raw takes 80 before armor, he takes 20 before his armor,
  verifies **AC-2**.
- An ally two cells away shares nothing, verifies **AC-2**.
- Last stand: at 30% he takes no damage for 2s, then the ally beside him is healed by the share of the
  total, once only, verifies **AC-4**.
- Judgement grows with the running total, verifies **AC-5**.
- No sharing while he is untouchable or the ally is lifted, verifies **AC-6**.
- A lethal hit triggers last stand at 1 health; ward, last stand and a Valkyrie catch each paired in a
  test, in that order, verifies **AC-4**.
- The shared part is not reflected and the attacker's meter counts both parts, verifies **AC-2b**.
- Same seed, same events, verifies **AC-2**.

## Build plan

1. Engine: the oath split in `damage()`, the `shared` cause, the capped running total, `shared` events;
   tests, satisfies **AC-2**, **AC-2b**, **AC-3**, **AC-6**.
2. Engine: one `untouchableUntil` mechanism (the Valkyrie lift moved onto it), last stand and its heal,
   and the `absorbed` amount; tests, satisfies
   **AC-4**, **AC-5**.
3. Content: the three character files with `{...}` tooltips; register them; roster counts; satisfies
   **AC-1**, **AC-8**.
4. Art: 3D looks with figures, pixel sprites, the untouchable halo; satisfies **AC-7**.
5. Balance: tools before and after, tune the shares, record in `docs/PLAN.md`; satisfies **AC-9**.

## Consequences

**Positive**:
- Templars get a legendary and a reason to place a carry by a tank.
- His strength grows with good play rather than raw numbers.

**Negative / tradeoffs**:
- A new branch in the hottest path (`damage()`); it must stay cheap.
- Against magic heavy teams the shared part may hurt him more than it saves.

**Neutral**:
- The battle report shows shared damage separately.

## Follow-up

- [ ] Templar trait tier at 6, once Templars have six lines.

## Assumptions to ratify

- Shares 20 / 30 / 40%, heal 30 / 40 / 50%, Judgement 50 / 75 / 100% of the total: starting points,
  tuned by the tools and recorded in `docs/PLAN.md`.
- Untouchable keeps him acting (unlike the Valkyrie's lifted allies).
- Two Paladins: the nearest shares.
