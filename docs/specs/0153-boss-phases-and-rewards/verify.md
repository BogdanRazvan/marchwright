# Verify: boss phases and rewards · spec 0153 · updated 2026-12-25

_Steps derived from spec 0153 acceptance criteria and its value sourcing table. `/check verify` runs these;
`/test` locks the durable ones._

## UI / manual

Run `npm run dev` and open the app.

- [x] Start a run and open the map: the act's boss shows by name and portrait, its escort and skills do not.
      Start again from the same seed: the same boss → AC-1, AC-2
- [x] Hover the boss on the map, open the library page and scout the boss floor: each says only "Fights with three
      hidden skills.", with no skill name or hint → AC-2, AC-9
- [x] Enter the boss fight: a wide bar at the top shows name, health, shield and notches at 66% and 33% → AC-10
- [x] At 3 seconds the opening skill is used and its name shows as a banner. The second is used the moment the boss
      reaches 66%, the third at 33%. All three keep repeating until it dies → AC-3, AC-4, AC-10
- [x] Open the battle inspector on the boss before and after a skill is used: the skill is listed only after → AC-9
- [x] At the fastest speed each banner still stays 1.5 seconds and the fight never pauses. Skip the fight: no
      banners. With reduced motion on, banners come and go without moving → AC-10
- [x] Beat the act 1 boss: 15 gold, then three cards (a tier 3 item, a unit, that boss's relic). Pick one: it is
      yours, and the act cleared screen follows → AC-11
- [x] Beat the act 2 boss: 20 gold, and the item card is tier 4 → AC-11
- [x] Reach the prize with a full warband: two different items of the same tier and the relic → AC-12
- [x] Pick the relic and equip it: it fills one item slot, and its card and tooltip say "Relic" → AC-13
- [x] Beat the act 3 boss: the run is won, with no gold and no prize screen → AC-14
- [x] Reload the page during a boss fight, then on the prize screen: same boss, skills and cards → AC-15
- [x] Win two plain battles (not elites, bosses or event fights): the second leaves a common item, with a toast naming it
      → AC-19

## Value sources

- [x] Which boss, and the three skills: play two seeds. Each gives its own boss and order, and repeats it → AC-1, AC-3
- [x] Fight outside a run: set up a boss in the testing area. It uses the skills picked in the editor, or the first
      three if none are picked → AC-3
- [x] Phase mark: raise a boss's max health with the floor multiplier. The phases still start at 66% and 33% of
      the new maximum → AC-3, AC-5
- [x] Skill damage: the same skill on a harder floor deals the same damage, since it is flat → AC-8
- [x] Summons: with a full board around the boss they take the nearest free cells, with their own stats → AC-8
- [x] Cinder Husk: 700 health and 45 attack damage, counts for no faction and gets no trait bonus → AC-8
- [x] Random or tied targets: replay one battle seed twice, the same units are hit → AC-8
- [x] Death Grip, Meat Hook and The Duel with no free cell beside the boss: the target is pulled in a line until
      something is in the way, one that can't move stays put, and the rest still happens → AC-8
- [x] Offering: with an ally more hurt than the Hollow King, the ally gets the shield. With him the most hurt, he does → AC-8
- [x] New bosses' stats: read `hiddenSkills` units in `src/content/characters`; the results are what counts, below → AC-16
- [x] Boss bar: it reads the same health and shield as the boss's own bar, and follows the first enemy with
      boss skills → AC-10
- [x] Prize gold and item tier: change `economy.bossGold` and `economy.bossItemTier`, and the prize follows.
      Revert after → AC-11
- [x] Prize unit: it follows the siege prize's rule, and the relic is that of the boss you fought → AC-11
- [x] Prize randomness: the same seed gives the same cards, and later shops do not change with your pick → AC-11

## Commands

- [x] `npm run check` → typecheck, lint and all tests pass → all
- [x] `npx vitest run tests/bosses.test.ts` → passes: every skill, phase marks, control halved, silence and stun
      rules, relic gate, prize → AC-1, AC-3 to AC-9, AC-11 to AC-15
- [x] `npm run bosses` → act averages 70, 60 and 50% within 5 points, each boss within 8, each skill within 10 of
      its boss (last run: 70.7, 58.8, 48.7) → AC-16, AC-17
- [x] `npm run bosses -- --runs 1700 --fights 1 --seed 40000` → at most 38.8% of the runs that begin act 2 clear it, and
      45.8% for act 3 (last run: 38.5 and 44.0). Do not compare with `--no-prize`: it keeps the harder floors, and the
      baseline (33.8 and 40.8) was measured on the old ones → AC-18
- [x] `npx vitest run tests/run.test.ts` → passes, with the test for the item from every second won battle → AC-19

## Acceptance-criteria coverage

- AC-1, AC-2 map steps · AC-3, AC-4 skill timing · AC-5 to AC-8 `tests/bosses.test.ts` and value sources ·
  AC-9 tooltip and inspector · AC-10 bar and banner · AC-11 to AC-14 prize steps · AC-15 reload ·
  AC-16 to AC-18 `npm run bosses` · AC-19 `tests/run.test.ts` and the two battles step
  (not tested yet: the fights that never count, such as encounters, duels and siege waves, and battles inside sites)
