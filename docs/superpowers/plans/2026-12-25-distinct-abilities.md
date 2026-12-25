# Distinct abilities: implementation plan

**Goal:** build `docs/specs/0166-distinct-abilities.md`, one faction a batch.
**How it runs:** in one session, batch by batch, each ending in its own commit on `main`.

## Every batch

- [ ] Write a battle test for each new behaviour in `tests/<faction>.test.ts`; see it fail.
- [ ] Add the engine pieces to `src/core` (pure, seeded), with checks in `src/core/content.ts`.
- [ ] Change the units in `src/content/characters/<faction>/`. Tooltips use tokens only.
- [ ] Tune with `npm run power`, `stars`, `factions`, then `sim -- --runs 500`, against the numbers from before.
- [ ] `npm run check` green, before and after in `docs/PLAN.md`, commit.

## Batches

- [x] 1. The Unlit
- [ ] 2. The Bramble Pact
- [ ] 3. The Chess Court
- [ ] 4. The Dreamwalkers
- [ ] 5. The Hourglass Monks
- [ ] 6. The Living Library
- [ ] 7. The Mirror Order, with Silvered Sister
- [ ] 8. The Barrow Host
- [ ] 9. The Dragon Cult
- [ ] 10. Oathsworn, Raider, Juggler, Shieldmaiden, Wolf Rider
- [ ] 11. The test for AC-1 and AC-2 over every line, then `npm run match-model`

## Engine pieces for batch 1

| Piece | Used by |
| --- | --- |
| Trigger `onStealth`: the owner just slipped into stealth | Sootling 2 and 3 star |
| Buff flags `keepsStealth`, `passes` (to the nearest ally on death), `shortSight` (range 1) | Candle Thief |
| Effect `swallow` (`radius`, `durationSec`, `steps` run when it eats a skill; the caster is the event source) | Lantern Eater |
| Buff flag `healsCaster`; passive `critStripsShield` | Pale Cutthroat |
| `silence.onFull`: steps run when a silenced unit's mana is full, which empties it | Vesper |
| Target `around` (enemies near the owner or an ally with a status); `targetHas` on `onAllyDeath` | Warden of Ashes |

## Edge cases to test

- Two cutthroats curse each other: healing moves once, never in a loop.
- A swallowed skill still costs its caster the mana.
- A candle on the last enemy has nobody to pass to.
- A swallow that ran out eats nothing.
- A healer out of the thief's reach still loses the heal, and a dead thief takes none.
