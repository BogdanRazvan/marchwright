# Verify: boss phases and rewards · spec 0153 · updated 2026-12-25

_Steps derived from spec 0153 acceptance criteria and its value sourcing table. `/check verify` runs these;
`/test` locks the durable ones._

## UI / manual

Run `npm run dev` and open the app.

- [ ] Start a run and open the map: the act's boss shows by name and portrait, its escort and skills do not.
      Start again from the same seed: the same boss → AC-1, AC-2
- [ ] Hover the boss on the map, open the library page and scout the boss floor: each says only "Fights with three
      hidden skills.", with no skill name or hint → AC-2, AC-9
- [ ] Enter the boss fight: a wide bar at the top shows name, health, shield and notches at 66% and 33% → AC-10
- [ ] At 3 seconds the opening skill is used and its name shows as a banner. The second is used the moment the boss
      reaches 66%, the third at 33%. All three keep repeating until it dies → AC-3, AC-4, AC-10
- [ ] Open the battle inspector on the boss before and after a skill is used: the skill is listed only after → AC-9
- [ ] At the fastest speed each banner still stays 1.5 seconds and the fight never pauses. Skip the fight: no
      banners. With reduced motion on, banners come and go without moving → AC-10
- [ ] Beat the act 1 boss: 15 gold, then three cards (a tier 3 item, a unit, that boss's relic). Pick one: it is
      yours, and the act cleared screen follows → AC-11
- [ ] Beat the act 2 boss: 20 gold, and the item card is tier 4 → AC-11
- [ ] Reach the prize with a full warband: two different items of the same tier and the relic → AC-12
- [ ] Pick the relic and equip it: it fills one item slot, and its card and tooltip say "Relic" → AC-13
- [ ] Beat the act 3 boss: the run is won, with no gold and no prize screen → AC-14
- [ ] Reload the page during a boss fight, then on the prize screen: same boss, skills and cards → AC-15
- [ ] Win two battles in a row that are not boss fights: the second leaves a common item, with a toast naming it
      → your decision of 2026-12-24 (more items), not in the spec

## Value sources

- [ ] Which boss, and the three skills: play two seeds. Each gives its own boss and order, and repeats it → AC-1, AC-3
- [ ] Fight outside a run: set up a boss in the testing area. It uses the skills picked in the editor, or the first
      three if none are picked → AC-3
- [ ] Phase mark: raise a boss's max health with the floor multiplier. The phases still start at 66% and 33% of
      the new maximum → AC-3, AC-5
- [ ] Skill damage: the same skill on a harder floor deals the same damage, since it is flat → AC-8
- [ ] Summons: with a full board around the boss they take the nearest free cells, with their own stats → AC-8
- [ ] Cinder Husk: 700 health and 45 attack damage, counts for no faction and gets no trait bonus → AC-8
- [ ] Random or tied targets: replay one battle seed twice, the same units are hit → AC-8
- [ ] Death Grip, Meat Hook and The Duel with no free cell beside the boss: no drag, the rest still happens → AC-8
- [ ] New bosses' stats: read `hiddenSkills` units in `src/content/characters`; the results are what counts, below → AC-16
- [ ] Boss bar: it reads the same health and shield as the boss's own bar, and follows the first enemy with
      boss skills → AC-10
- [ ] Prize gold and item tier: change `economy.bossGold` and `economy.bossItemTier`, and the prize follows.
      Revert after → AC-11
- [ ] Prize unit: it follows the siege prize's rule, and the relic is that of the boss you fought → AC-11
- [ ] Prize randomness: the same seed gives the same cards, and later shops do not change with your pick → AC-11

## Commands

- [ ] `npm run check` → typecheck, lint and all tests pass → all
- [ ] `npx vitest run tests/bosses.test.ts` → passes: every skill, phase marks, control halved, silence and stun
      rules, relic gate, prize → AC-1, AC-3 to AC-9, AC-11 to AC-15
- [ ] `npm run bosses` → act averages 70, 60 and 50% within 5 points, each boss within 8, each skill within 10 of
      its boss (last run: 70.7, 58.8, 48.7) → AC-16, AC-17
- [ ] `npm run bosses` against `npm run bosses -- --no-prize`, same seeds → the prize adds at most 5 points to acts
      2 and 3 (last run: +4.7 and +3.2) → AC-18

## Acceptance-criteria coverage

- AC-1, AC-2 map steps · AC-3, AC-4 skill timing · AC-5 to AC-8 `tests/bosses.test.ts` and value sources ·
  AC-9 tooltip and inspector · AC-10 bar and banner · AC-11 to AC-14 prize steps · AC-15 reload ·
  AC-16 to AC-18 `npm run bosses`
- AC-18 also says no table for floors 1 to 14 changes. You overrode that on 2026-12-24: those floors rose in acts 2
  and 3 so the gold could stay at 15 and 20. Do not fail the build on it. The spec text still needs updating.
