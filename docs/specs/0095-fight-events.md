# 0095 Fight events: a traveler and the weather

**Status**: Accepted (built 2026-12-08)

Asked 2026-12-07: some fights open with an event you did not see coming. A traveler who fights for you
if you pay him, or for the enemy if you don't; or weather that changes how the fight plays.

## Behaviour

- **When.** Entering a battle, elite or muster place rolls a fight event with chance
  `config.fightEvents.chance` (0.22). Bosses never get one. The map shows nothing: you learn of it when
  the prepare screen opens.
- **Which.** One of the four kinds, each equally likely, never the same kind as the run's last fight
  event (`RunState.lastFightEvent`). Rolled from the run seed and the place (like terrain), so no dice
  stream moves and the same place always rolls the same.
- **The dialog.** The prepare screen opens with a short dialog: a "!" mark, the event's name, a short
  story (data in `src/content/fightEvents.ts`) and what it does in numbers (from config).
- **Traveler.** A wandering sellsword: any 1 star unit of any faction, also factions this run never meets,
  with the floor's enemy scaling. He counts toward his side's synergies and gets their bonuses
  (asked 2026-12-08).
  - "Hire him" pays his price (the unit's cost plus `travelerFee`): he fights on your side.
  - "Send him off" (or too little gold): he joins the enemy. Win anyway and you get `travelerBounty`
    gold on top of the fight's pay.
  - He never takes a board slot, and he is drawn in his own colour (amber), not your blue or the enemy's
    red, with an amber ring and name tag.
  - Hired and the fight won, he joins your bench for good (asked 2026-12-28), if it has room or he completes an
    evolution. Else he leaves after the fight. He is never of a line you own at 3★.
  - The choice is made before the fight; Fight stays locked until you answer.
- **Lightning storm.** Every `storm.everySec` (5 s) a bolt hits one random standing unit, either side,
  for `storm.hitPct` (12%) of its most health, as true damage.
- **Gale.** Everyone moves `wind.movePct` (40%) slower.
- **Rain.** Ranged basic attacks deal `rain.rangedPct` (30%) less damage.
- **During the fight** the battle shows the weather (rain streaks, wind streaks, a flash on each bolt) and
  a chip naming the event.
- **Testing area.** The fights tab has an Event picker: none, storm, gale, rain, a traveler for the
  player, a traveler for the enemy.

## Data

- `BattleInput.weather?: 'storm' | 'wind' | 'rain'`; `BattleUnitSetup.traveler?: true` (also on the
  `unitSpawned` event). New battle event `lightning` and damage cause `weather`.
- Prepare phase `fightEvent?: FightEvent`; `RunState.lastFightEvent?: FightEventKind`.
- New action `travelerChoose { hire: boolean }`.
- `BattleReward.traveler?: number`: the bounty, shown on the result.

## Assumed

- Bosses get no fight events (boss fights stay as designed).
- Gold is the only price; refusing is always possible.
- Lightning can strike either side, summons included.

## Verify

- `tests/fightEvents.test.ts`: the roll's chance and no repeat, the traveler's side and pay, each weather's
  effect in a battle.
- Prepare screen with each event: the dialog, the hire choice, the chip, the weather in the battle.
