# 0112: The Deepforge Dwarves

A sixth faction. Short, bearded and loud: they dig, they hammer and they bring a cannon.

Status: built 2026-12-11, all three stages.

## The roster (approved by the user)

| Unit | Rarity | Class | Passive | Active | Evolves |
|---|---|---|---|---|---|
| Anvilguard | common | vanguard, melee | **Shrapnel**: a shield he made that breaks bursts, hurting enemies around the shielded unit | **Rivet**: hammers a shield onto the most hurt ally beside him, or himself | Forgewarden, Anvil Thane |
| Sapper | common | blade, melee | **Tunnel**: goes underground as the fight starts and digs to the farthest enemy; pops up beside it and stuns it for the time he spent underground plus 0.5s | **Short Fuse**: a bomb sticks to his target, moves with it and blows up after 2s, or at once if it dies | Blastminer, Master of Mines |
| Thunderer | common | marksman, range 3 | **Kickback**: every 4th shot pushes the target back 1 cell | **Both Barrels**: blasts the target and everyone beside it back 1 cell; any that can't be pushed are stunned | Boomgunner, Thunderlord |
| Tinkerer | rare | mystic, summoner, range 3 | **Spare Parts**: gains mana when one of his machines breaks | **Clockwork Turret**: builds a small, fast turret that breaks easily, at most 2 at once | Machinist, Grand Artificer |
| Steam Knight | unique | vanguard | **Eject**: when his machine breaks he fights on with a wrench, weaker | **Piston Punch**: punches the target up to 3 cells back; if it slams into another enemy both are hurt and stunned 1s | Steam Lord, Iron Juggernaut |
| Mountain King | legendary | mystic, range 2 | **Aftershock**: every 4th skill your team casts hurts and slows all enemies | **Split the Earth**: a chasm through the enemy side for 4s; enemies on it are hurt and stunned, nobody can cross | High King, Worldbreaker |
| Master Bombardier | legendary | marksman, range 5 | **Big Bertha**: fires whenever the faction cannon fires; with no cannon standing, fires on its own every 6s | **Overload**: one huge shot at the biggest crowd throws everyone hit outward | Siegewright, Doomcannon |

## The trait

- **3 dwarves**: you get a cannon. Drag it to any free cell of your half before the battle.
- **5 dwarves**: the cannon also reloads faster each time a dwarf casts.

The cannon is a summon: it can be attacked and destroyed, it never moves, it does not keep a side in the
fight, and it does not use a board slot. An enemy team with the trait gets one too, on its back row.

## Rules

- **R1** The cannon stands on the cell the player chose, or the nearest free cell of that team's half. With
  no choice made: the middle of the back row.
- **R2** Dropping the cannon on a unit swaps the two.
- **R3** `TraitThreshold.cannon` names the unit and, at 5, the seconds each dwarf cast takes off its reload.
- **R4** A shield bursts only while the Anvilguard who made it is alive, and only when damage breaks it.
- **R5** Underground a Sapper is hidden, untouchable, idle and off the board. He digs 3 cells a second and
  follows his mark (ties for farthest at random). If it dies he goes on to the enemy nearest to where he is.
  He comes up on the free cell nearest it, siege walls or not, and keeps it as his target.
- **R6** A bomb blows up even when its Sapper has died. It hurts the enemies of the Sapper within its radius.
- **R7** Both Barrels pushes the farthest enemy first, so a column moves together.
- **R8 (Big Bertha)** A passive can listen to `onCannonFire`, and an `onInterval` trigger with
  `withoutCannon` only counts while its team has no standing cannon. A destroyed cannon counts as none.
- **R9** A `summon` effect may carry `max`: that many of the owner's own stand at once, and a cast past it runs
  `full` on them instead (the Tinkerer repairs his turrets). `onSummonDeath` fires on whoever built the unit,
  if still alive. The faction cannon is nobody's: it does not count.
- **R10 (Eject)** `PassiveDef.eject` names the pilot who takes over when a machine breaks. The pilot keeps the
  side in the fight, has no items, and counts as a quarter of its health in sieges. A machine leaves no corpse to
  raise. With `rebuild`, a pilot who lives long enough brings the machine back, once, without its items.
- **R11 (Slam)** A push may carry `slam`: effects on both units when the pushed one is stopped by one of its allies.
- **R12 (Chasm)** It opens along the row of the enemy's half with the most enemies (a tie: the one nearest the
  middle), the board's whole width. With no enemy left in that half, the fullest row anywhere. Nobody, friend or
  foe, can step, be pushed or appear on it while it is open. Units caught on it can walk off; a leap or a tunnel
  passes it. It stays open when its maker dies.
- **R13 (Aftershock)** `onTeamCast` fires on every ally each time one of the team casts its skill, free casts included.
- **R14 (Overload)** A push may be `outward`: away from the middle of the strike that carries it, the outermost
  units first. Whoever stands right in the middle is pushed away from the shooter.

## Stages

1. The trait, the cannon, the three common lines (9 units), the Big Bertha rule. **Built.**
2. The Tinkerer line. **Built.**
3. The Steam Knight, Mountain King and Master Bombardier lines. **Built.**

## Acceptance

- **AC-1** With 3 distinct dwarves on the board a cannon stands on the prepare screen and fights.
- **AC-2** It can be dragged; its place is kept between fights and in the save.
- **AC-3** With 5, a dwarf's cast brings the next shot sooner.
- **AC-4** Each unit's passive and skill do what the table says (`tests/dwarves.test.ts`).
- **AC-5** `npm run check` green; balance measured and recorded in `docs/PLAN.md`.

## Assumed

- Growth: each line keeps its two skills and gains one twist per star (Forgewarden also shields himself,
  Anvil Thane shields everyone beside him; Blastminer also stuns one enemy beside the farthest, Master of Mines bombs two enemies and
  blasts the ground where he digs up; Boomgunner kicks every 3rd shot, Thunderlord's blast also burns).
- On a siege's later fights the cannon follows R1 from its usual cell.
- The Tinkerer: with both turrets standing, his cast repairs them. From two stars a turret that breaks bursts and
  hurts the enemies beside it; the Grand Artificer builds two at once, at most three. Turrets never move, take
  no items and do not count as dwarves. His attack throws brass cogs.
- The Steam Knight: the Steam Lord also stuns the enemies beside him for 1s when he lands; the Iron Juggernaut also
  rebuilds his machine at 30% health after 6s alive, once a fight.
- The Mountain King: the High King's chasm slams shut, hurting enemies on it or beside it; the Worldbreaker opens a
  second chasm down the fullest column of the enemy's half, and his Aftershock comes every 3rd skill. The chasm's
  stun lasts 1s, 1.25s and 1.5s.
- The Master Bombardier: each Big Bertha shell and Overload shot marks the ground and lands 1s later. From two stars
  an enemy Overload cannot move is stunned 1.5s; the Doomcannon's Overload hits a 5×5, and his Big Bertha fires a
  second shell at a random enemy.
