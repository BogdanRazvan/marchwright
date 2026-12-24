---
name: character-builder
description: Add a character line (1, 2 and 3 star, each evolving into the next) to a Marchwright faction from a character sheet or a short brief like "add another mage to the Eastern Empire". Use whenever asked to create, add or redo characters or an evolution line.
---

# Character builder

Asked for one unit, not a line? Make only that one, with `upgrade: []`, `lineEnds: true` and
`unlocked: false`, and tell the user it stays out of runs. A unit that can't evolve hurts runs (one
took the sim from 41% to 32% wins). Once its line is built, set `unlocked: true` on the 1 star.

One request = one line of three files: 1 star `upgrade: ['<2 star id>']`, 2 star
`upgrade: ['<3 star id>']`, 3 star `upgrade: []` plus `lineEnds: true` (unless a 4 star is asked).
The Dao line (spec 0028, `src/content/characters/empire/dao_*.ts`, `daoist.ts`, `tests/dao.test.ts`)
is the worked example; copy its shape.

## 0. Fit the faction

- A faction has 6 lines (exceptions are fine when asked for) and at least 1 common (cost 1), so a
  run can start on it. Count the faction's lines and commons before proposing a new one.
- Mix the classes, but lean into the faction's specialty:
  - The Oathbound: strong physical defence and physical ranged damage.
  - Eastern Empire: ninjas, stealth and tricks.
  - The Frostborn (`northmen`): raw damage and frost.
- A new line sharpens its faction's shape (rarity mix, trait, fight pattern); it never copies
  another faction's specialty.

## 1. Fill the sheet, one per star

If the user gave a short brief, write this sheet for all three yourself, show it, and get a yes
before coding. If they gave the sheet, map it as is.

```
<n>. <Name>
Looks: ...
Types: <rarity>, <n> star
Range: <cells, 1 = melee>
Attack priority: ...
Turn speed: very slow | slow | normal | fast | very fast
Battle style: dps | tank | support | disabler | summoner (first = main job)
Class: vanguard | blade | mystic | marksman (one per line, never changes on evolution)
Overall stats: low/normal/high defense, low/normal/high attack
Abilities: Passive: ... Active: ...
Upgrades to: <next name>
```

## 2. Map words to data

- Turn speed: very slow 264, slow 336, normal 480, fast 624, very fast 768 (degrees per second).
- Rarity follows price on the 1 star: common 1, rare 2, unique 3, legendary 4 (`tests/characters.test.ts`).
  Evolutions keep the base's rarity; their `cost` is worth (Dao: 4, 8, 20).
- Stats: copy a unit of the same faction, stars and worth, then move only what the sheet says
  ("low defense" = armor and magicResist under it).
- Attack priority: `targeting` in `CharacterDef` (`nearest` is the default: a random enemy in
  reach, else the nearest; omit it then). Anything else needs a new mode, see step 3.
- Abilities: express them with `src/core/effects/types.ts` (target kinds, effects, triggers) and
  helpers in `src/content/elements.ts`. Descriptions use `{...}` tokens, never typed numbers.
- If the sheet is vague ("a few seconds", "most powerful", "big chance"), pick a value, and write
  it in the spec under "Assumption built on".

## 3. When the engine can't express it

New target kinds, stats, triggers or step flags go in `src/core` (pure, seeded `Rng` only), with
the stat default in `src/content/config.ts` and a test. Record each one in the spec.

## 4. Files to touch

- `src/art/spellLook.ts`: a `SIGNS` entry for each new active's id; a test fails without one.
- `src/content/characters/<faction>/<id>.ts` × 3, listed in `characters/index.ts`.
- `class: '<id>'` next to `faction` in every file of the line; a new class needs a `kind: 'class'` trait
  (see faction-builder).
- `looks`: KayKit `body`, `props`, `clips`, hues, and `looks.figure` with its own build, head and
  garb per star (`tests/figures.test.ts` fails on a repeat). New hair or headwear needs a mapping
  in `src/art/human.ts`. Show growth across stars (cape, circlet, crown, longer beard).
- Pixel sprite: `src/art/sprites/units/<id>.ts` (use the faction's own kit if it has one: `undead()` for the Barrow Host, `frostborn()` for the
  Frostborn; else copy a `humanoid` one). It needs its own silhouette, not a new hat on a shared body, add to
  `src/art/sprites/index.ts`, new colours as a ramp in `src/art/sprites/ramps.ts`, then
  `npm run sprites` and look at `docs/sprites/<id>.png`.
- A new rarity in a faction or roster count change: update `rarityOdds` in `config.ts` if that
  rarity is offered at 0%, and the roster counts in `tests/content.test.ts` / `characters.test.ts`.
- `tests/<line>.test.ts`: one battle test per passive and active.
- Spec `docs/specs/NNNN-<line>.md` (sheet, assumptions, ACs) and a dated `docs/PLAN.md` entry.

## 5. Balance and gate

For a 1 star, also run `npm run power`: within 0.25 of its cost peers. Then `npm run stars` must end
with 0 rarity breaks. Check both: a unit can pass one and fail the other.

Run `npm run stars` and `npm run evolutions` before and after; each star must step up over the
last. Run `npm run sim -- --runs 500` (bot win rate 25-40%). Record before and after numbers in
`docs/PLAN.md`. `npm run check` must be green. Commit as `<Line name>: <what it adds>`.
