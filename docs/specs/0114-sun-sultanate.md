# 0114: The Sun Sultanate

A seventh faction from the desert, with six lines of three stars each: 18 units, three djinn summons, a
faction trait and the engine rules they need. The user replaced the first legendary line, the Sphinx, with the
Grand Vizier (2026-12-12).

Status: built 2026-12-12.

## The trait (approved by the user)

**Sandstorm** (4 or more Sultanate units): every 5s, every enemy misses 60% more for 4s (50% until the 2026-12-12 balance pass). The roster proposal
said every 6s for 3s at 25%. That measured +4% team power, under the 3 to 5.5% per slot band. The numbers in
the table are the tuned ones (see `docs/PLAN.md`).

## The roster (approved by the user)

Each keeps its line's skill and passive and adds the one twist listed. A 3 star keeps its 2 star's twist.

| Line (rarity)            | 1 star                                                                                 | 2 stars                                              | 3 stars                                                             |
| ------------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| Dune Runner (common)     | Dune Dash at the weakest enemy; Mirage blocks the first blow                           | **Dune Stalker**: the image comes back every 8s      | **Sand Wraith**: whoever strikes the image is taunted to him        |
| Camel Archer (common)    | Sand Volley blinds 3 enemies; Hit and Run falls back every 3rd hit                     | **Dune Rider**: each fall back looses a free shot    | **Horse Lord**: the volley blinds the target and everyone beside it |
| Sun Priestess (rare)     | Sunflare burns a line and heals the most hurt ally; Noon turns overheal into a shield  | **Solar Oracle**: the ray blinds                     | **High Priestess**: a second ray along the enemy row                |
| Sand Warden (rare)       | Sand Wall stops shots for 3s; Shifting Sands: untouchable for 1s every third hit taken | **Dune Warden**: a shooter stopped by the wall slows | **Sandstorm Lord**: the wall spans the whole row, for 4s            |
| Djinn Binder (unique)    | Binds a djinn; Three Wishes: haste, a shield, then a blast, in turn                    | **Lamp Keeper**: every wish makes his djinn grow     | **Master of Djinn**: two djinn                                      |
| Grand Vizier (legendary) | Whispered Command: the strongest enemy fights for him for 3s                           | **Shadow Vizier**: also takes that enemy's buffs; 4s | **Vizier of Night**: the turned enemy stays turned until it dies    |

## Rules

- **R1 (sand walls)** `sandWall` raises a wall on the row in front of its owner, `width` cells wide and
  centred (0 is the whole row), for `durationSec`. A shot at a unit behind the wall stops at it: the damage is
  blocked and the wall's `onBlock` effects hit the shooter. A new wall replaces the owner's old one, and the
  wall falls when its owner dies. Events `wallRaised` and `wallFell` draw it (`src/render3d/sandWall.ts`).
- **R2 (blocks)** `block` with `refill` tops the count up to `n` instead of adding. The `onBlock` trigger fires
  on the blocker with the attacker as its source.
- **R3 (charm)** `charm` turns the target to the owner's side for `durationSec`, or until it dies when 0. It
  drops its target, its new allies stop fighting it, and it shows the `charmed` status. A turned unit keeps
  neither side in the fight, like a summon. Bosses and statues are immune. `stealBuffs` moves the target's
  buffs (statuses its own side gave it) to the owner with their time left.
- **R4 (turns)** `everyNAt` sets which count of an `everyN` trigger fires (default 0), so three triggers with
  `everyN: 3` and `everyNAt` 1, 2, 0 take turns.
- **R5 (Noon)** `passive.overflowShieldSec` turns a heal's overflow into a shield that lasts that long.
- **R6 (camels)** A rider's mount may be a camel (`mount.hump`). `src/art/sprites/kit/camel.ts` builds each
  camel pose from the horse's: no mane, a long curved neck and small head, a hump under a raised saddle, a
  short tufted tail. The first build only put a hump on the horse, which still read as a horse. It counts as a Sultanate mark, and the Templars' "on horseback" mark leaves camels out.
- **R7 (team triggers)** A `teamOnce` trait trigger moves to the first living ally when the unit carrying it
  dies. Before this, the Sandstorm stopped when its host fell.

## Assumptions

- Assumed: the Sandstorm hits every enemy, not only those on the enemy half.
- Assumed: Sunflare heals the single most hurt ally, not a row of allies.
- Assumed: the Horse Lord's "cone" is the target and every enemy beside it.
- Assumed: the Dune Warden's slow lands on shooters the wall stops, not on everyone near it.
- Assumed: the camel moves with the horse's gait (its poses come from the horse's), not a gait of its own.
- Assumed: the Grand Vizier line is a Mystic (a caster), so the Sultanate has three Mystic lines and one Vanguard.
- Assumed: "the strongest enemy" is the one with the most stars (a random one among ties).
- Assumed: both acts' enemy budgets are cut 9%. A pool of seven factions makes merges rarer for the player;
  numbers in `docs/PLAN.md`.

## Acceptance criteria

- **AC1** The Sandstorm and each skill and twist above work in a battle (`tests/sultanate.test.ts`).
- **AC2** Each unit has its own sprite and silhouette, with a Sultanate mark and no other faction's
  (`tests/sprites.test.ts`, `tests/factionLooks.test.ts`).
- **AC3** All six lines are in the run pool and evolve to 3 stars (`tests/content.test.ts`).
- **AC4** The Sandstorm is inside its band (`npm run factions`).
- **AC5** No Sultanate unit beyond ±0.25 of its cost peers at 5 a side; no Sultanate star link under +100% and
  no rarity break.
- **AC6** Bot win rate over both acts between 25% and 40%.
