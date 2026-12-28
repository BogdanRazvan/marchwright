# 0166. Distinct abilities: no copied skills, and every star changes how a unit plays

**Date**: 2026-12-25
**Status**: Accepted (approved by the user on 2026-12-25)

## Why

Too many units feel alike. Several lines share one skill under different names, and 54 of the 123 player lines
only get bigger numbers from 1 to 3 stars, so upgrading them brings nothing new to play with.

## Goals

- Each copied version of a skill stays on one line; the other lines get a skill of their own.
- In the 54 lines, the 2 star and the 3 star each change what the unit does, on top of what it already did.
- The new behaviour uses the faction's own idea (mirrors, sleep, the egg, stealth, thorns) where it can.

## Not included

- New units, sprites or faction bonuses. Units summoned here already exist.
- The 18 lines where only one of the two upgrades is numbers only. Their other upgrade already changes something.
- Stronger units overall: a new effect is paid for with lower numbers.

## Approaches

1. **Build on the line (chosen, my call)**: a line keeps its core skill; each star adds or changes one behaviour.
   Players still recognise the unit, and it stays readable in a fight.
2. **A new skill at every star**: the most variety, but an upgrade could break the team it was bought for.
3. **Pick one of two upgrades**: the most choice, but it needs new screens, and bot and save changes.

## Part 1: copied skills

These lines keep the shared version: Pit Brute, Scale Guard and Librarian (shield and taunt, each with its own twist),
Fire Eater and Sun Priestess (fire in a line), Spear Chucker (hit and bleed), Stalker and Shade (more damage under half
health), Gravedigger (dig up a minion), Vesper and Warden of Ashes (silence), Acolyte and Moon Priestess (heal the most
hurt), Velite (bonus beside an ally), Tinkerer (mana when a summon dies), Bishop (shield on cast).

| 1 star unit | Replaces | New version |
| --- | --- | --- |
| Shieldmaiden | Shield Bash | Leaps to the most hurt ally and shields it. The 2 star adds the stun it already has. The skill is now called Winged Descent at 1 star too. |
| Wolf Rider (all stars) | Pack Hunt | When an ally hits the rider's target, the wolf bites it too, at most once a second. |
| Silvered Sister (all stars) | Twin Light | Links the most hurt ally and a random one for a few seconds: healing either heals both. |
| Lantern Eater | Swallow Light | For a few seconds, swallows the next enemy skill cast within 2 cells: it does nothing and heals him. |
| Clock Knight | Pendulum | His skill holds back the damage he takes for 2 seconds (2.5 from 2 stars) while enemies next to him must attack him. Then half lands on him and half on enemies next to him. His strike every 12 seconds stays. |
| Dream Knight | Sleepwalker's taunt | Each stun, sleep or root that Rouse ends lands on the enemy nearest that ally, for the time it had left (at least 1 second). |
| Ember Monk | Dragon's Breath | Leaves the line of cells burning. Each enemy burnt there feeds the egg. |
| Lens Grinder | Focus Beam | The beam also bounces off the nearest ally holding a mirror, to the enemy nearest that ally. |
| Sundial Keeper | Noon Ray | A beam sweeps once around him like a clock hand and hits each enemy it passes. |
| Bramble Archer | Barbed Shot | Ties the target to the enemy nearest it. Both bleed when they move apart. |
| Bramble Imp | Thorn Lash | Stores the damage his thorns return, then releases it on enemies next to him. |
| Bramble Stalker | Rending Cut | Deals all the bleed left on the target at once and heals from it. |
| Pale Cutthroat | Quiet Cut's bonus | For a few seconds, healing on the target goes to her instead. |
| Candle Thief | Douse's silence | Sets a candle on the target and hides: allies can attack it without leaving stealth. |
| Kobold Digger | Dig Up | Kobolds tunnel and come up around the farthest enemy. |
| Shard Thrower | Shatter, Splinters | Each hit lodges a shard. The skill pulls every shard back, cutting enemies beside its way (within 1 cell). |
| Bookworm | Bookmark | When a paper worm dies, the buffs it stole go to the ally nearest it. |
| Briar Crone | Briar Ward | Allies heal when they hit a rooted enemy. |

## Part 2: the 54 lines

Each star keeps what the star before it does. The 1 star is as today unless Part 1 changes it.

### The Unlit

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Sootling | Hiding leaves smoke: enemies next to her miss some attacks for a while. | On hiding, she leaps to the weakest enemy, at most every 2 seconds. |
| Candle Thief | When the marked enemy dies, the candle passes to the nearest one. | The marked enemy can only attack units next to it. |
| Lantern Eater | Spits the swallowed skill back as damage to its caster. | Swallowing a skill sends every Unlit ally into stealth. |
| Pale Cutthroat | Critical hits remove the target's shield. | If the target dies, she leaps to the next weakest enemy and curses it too. |
| Vesper | A silenced enemy with full mana loses it all and takes damage for it. | Every third Blackout silences the whole enemy team. |
| Warden of Ashes | Embers also burst from allies he has shielded. | When an ally he shielded dies, the others slip into stealth. |

### The Bramble Pact

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Bramble Imp | The release also roots. | His thorns also strike back for Bramble allies next to him, and that is stored too. |
| Bramble Archer | An enemy that walks between the tied pair is tied in. | When one of the pair dies, the other is dragged to it and tied to a new enemy. |
| Briar Crone | When the roots end, they leave a thorn trap on the cell. | Drags the caught enemies together before rooting them. |
| Bramble Stalker | Leaps to the enemy that bleeds most before she cuts. | Also bursts the bleed on enemies next to the target. |
| Thorncaller | An enemy that dies near him bursts into thorns. | The storm follows its target and strikes three times. |
| Bramble Heart | The Thicket reaches one cell further after the first cast. | When he dies, the Thicket stays and strikes a few more times. |

### The Chess Court

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Pawn | En passant: strikes an enemy for free the first time it walks up next to him. | On promotion, a new Veteran Pawn enters on your back row. |
| Rook | An enemy he pushes into another is stunned, and so is the other. | After castling, rams the row or column with the most enemies from where he stands, and pushes them back. |
| Court Knight | If Fork hits two or more enemies, he leaps once more. | Each kill makes the next Fork stun. |
| Bishop | The beams remove burn, poison, frost, bleed and hex from allies. | The beams stay for a few seconds and pulse three times. |
| Queen's Guard | If the charge kills, she charges again. | The charge strikes in all eight directions where she lands. |
| Prince | Names the ally with the most stars champion: it fills its mana. | Check: the first enemy to strike him in melee is stunned, once a fight, and allies near him turn on it. |

### The Dreamwalkers

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Sleeper | An enemy at full drowsiness falls asleep. | When a sleeper of hers wakes or dies, the sleep passes to the nearest awake enemy, once a cast. |
| Dream Knight | Whoever breaks his shield falls asleep. | Allies he rouses can't be stunned, rooted or put to sleep for a few seconds. |
| Nightmare | When she kills a sleeper, the nearest enemy falls asleep. | If her target is already asleep, she can't be hurt until it wakes. |
| Counting Sheep | On each cast his sheep jump onto the target and knock it back. | Every fourth sheep he calls puts the awake enemy with the most attack damage to sleep. |
| Sandman | Enemies that wake from his sand miss some attacks. | The cloud stays: enemies that walk into it fall asleep. |
| Insomniac | His attacks on a sleeper pass through it and hit up to 2 cells behind it. | Part of his damage to a sleeper is stored and hits it again when it wakes. |

### The Hourglass Monks

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Clock Knight | When the held damage lands, whoever dealt it is stunned. | Holds back damage for allies next to him too. |
| Chronicler | An enemy that left the marked cell in time is slowed. | Foretold also lands again on the cell where it first hit. |
| Sand Novice | The mana he gives is taken from enemies near him. | Sends the most hurt ally back to the health it had 2 seconds ago, if that was higher. |
| Moth of Hours | The free strike hits every slowed enemy next to him. | Stops time for his target: it can't act, the damage dealt to it waits, then lands at once. |
| Sundial Keeper | A second beam sweeps opposite the first. | The beams stop on the most hurt enemy and stay on it. |
| Child of Yesterday | When a past self falls, he heals. | New past selves arrive with every age bonus he has gained. |

### The Living Library

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Scribe | The random word also lands on the enemy nearest the target. | Every third cast writes all three words at once. |
| Librarian | Enemies that can't cast lose mana every second. | The mana they lose is shared by Library allies. |
| Footnote | The mana he strikes out goes to the ally closest to casting. | His skill also moves part of the enemy's health to the most hurt ally, as far as their health shares differ and up to a limit; never from a boss. |
| Bookworm | A worm that steals a buff heals and grows tougher. | Worms eat enemy shields too and give them to their maker. |
| Ink Blot | Each attack an inked enemy misses heals him. | When an inked enemy dies, an Ink Blot rises from it for a few seconds, up to a limit at once. |
| Reader | The first ally to die is written back in at the next cast, with part of its health. | Each enemy The End kills gives every ally mana. |

### The Mirror Order

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Glass Novice | A mirror he gave shields its holder when it sends a skill back. | A skill sent back by one of his mirrors also hits enemies next to its caster. |
| Shard Thrower | When an enemy with shards dies, they fly into enemies near it. | If the pulled shards hit three or more enemies, he gains a mirror. |
| Lens Grinder | The beam bounces through every ally holding a mirror. | An enemy hit by two or more beams of one cast is stunned. |
| Echo | Each cast leaves a glass double beside him for 2.5 seconds; enemies next to it must attack it. | The enemy he copies loses what he copied while it lasts. |
| Kaleidoscope Child | A breaking shard makes enemies next to it bleed. | When he would die, one of his shards breaks instead and he takes its place, at most twice a fight. |

### The Barrow Host

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Barrow Wight | Chill Touch also steals the target's buffs. | Your summons get a share of the strength he steals. |
| Bone Archer | His skeleton archers go for marked enemies first. | On each cast, his skeleton archers shoot along with him. |
| Shambler | If Devour kills, Reassemble is ready again. | As a bone pile, he poisons enemies next to it. |
| Fallen Knight | Your summons near the enemy he drags in turn on it. | Drags in the enemy with the most mana as well; summons near either turn on the nearer (2026-12-28). |
| Bone Priest | The summon he offers bursts and hurts enemies next to it. | The summon he offers rises again after 3 seconds, once. |
| Shade | If Soul Rend kills, she becomes untouchable and leaps to the most hurt enemy. | Wail stuns every enemy next to her and silences them. |
| Necromancer | A chained enemy that dies rises as a skeleton minion. | Enemies that hit his phylactery are chained together. |

### The Dragon Cult

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Ember Monk | The fire spreads one cell each second, toward the nearest enemy not yet in it. | When the egg hatches, every cell he set burning erupts and goes out. |
| Kobold Digger | Kobolds that come up steal mana for the egg. | A kobold that dies leaves a pit that roots the next enemy to step in. |
| Hoard Keeper | The mana he takes also shields the egg or dragon. | If the egg breaks, every cultist gains mana from what it held. |

### Single lines

| Line | 2 star adds | 3 star adds |
| --- | --- | --- |
| Oathsworn (Oathbound) | Judgement heals the most hurt ally for part of its damage. | When he returns from being untouchable, Judgement strikes every enemy next to him. |
| Raider (Frostborn) | A Hew that kills spreads frost to enemies next to the victim. | A Hew on a chilled enemy jumps on to the next chilled enemy within 3 cells, once each. |
| Juggler (Carnival) | Every third knife is a torch and burns, Stray Knife's counted too. | A knife that kills bounces once more. |

## Part 3: the 13 upgrades that only raised numbers

Approved on 2026-12-26. Each star keeps what the star before it does, so a 2 star's new ability stays on the 3 star.

| Upgrade | What it adds |
| --- | --- |
| Knight Brother (3 star) | When he kills, the enemy with the most attack damage must come and attack him. |
| Winter Lord (2 star) | The Blizzard moves on: 2 seconds later it strikes the group that is most crowded then. |
| Ossuary Keeper (3 star) | A death next to one of his skeletons raises a skeleton too, wherever he stands. |
| Pestilent (2 star) | A poisoned enemy that casts passes its stacks to enemies next to it, and keeps them. |
| Boomgunner (2 star) | Kickback pushes the whole line of enemies behind the target. |
| Sandstorm Lord (3 star) | When the sand wall falls, enemies in it or next to it are stunned. |
| Vizier of Night (3 star) | Whoever kills the turned enemy fights for you for a while. |
| Hollow Witch (2 star) | Bad luck: whoever kills one of her cats misses half its attacks for a while. |
| Triarius (3 star) | When an ally falls near him, he steps into its place and blocks one more attack. |
| Consul (2 star) | The ally that kills an enemy takes the mana it had. |
| Zealot (2 star) | His own death feeds the egg and heals the most hurt ally. |
| Dragon Knight (3 star) | Whoever breaks one of his shields burns. He guards the hatched dragon as he does the egg. |
| Mirror Saint (2 star) | A mirror given to one of the linked pair goes to both. |

## Part 4: the second look (2026-12-26)

The user asked for another check of every ability, text, look and combination. Four reviewers read all 369 units. These lines still
played like another one, or shared a name, and changed:

| Unit or line | What it does now |
| --- | --- |
| Necromancer line | Phylactery: the pause before he comes back is shorter for every unit that dies in it. |
| Strongman line | Human Cannonball: throws his target into the farthest enemy. |
| Acrobat line | Misdirection: a blow he dodges lands on an enemy next to the attacker. |
| Chunin | Shuriken: every fifth attack hits every enemy near him. Substitution: under half health he leaves a decoy and hides. |
| Hedge Witch line | Wither also hits every hexed enemy for a part. |
| Nightmare line | Night Ride drives off the enemies next to her target. |
| Fire Eater line | Fed by Fire: hitting burning enemies gives him mana. |
| Priest | Searing Faith: the ally he blesses burns what it attacks. |
| Plague Bearer line | Plague Flask spreads the poison already on the target. |
| Shade line | Soul Rend hits a target with no friend beside it twice as hard. |
| Rook | Battering Ram pushes his target, follows it and strikes again. |
| Rikishi | Tachiai holds his target in place and makes it fight him. |
| Bone Priest line | Bone Ward blocks two basic attacks each for him and the allies next to him. |
| Marshal, Moon Priestess, Horse Lord, Harpooner | Bulwark taunts; Moonlight dazzles; Sand Volley hits everyone near; Blood in the Water. |

New names, since two things shared one: Briar Stalker (was Thorn Stalker), Mass Blessing, Unshaken, Ice Breaker, Tithe, Weakest First.

The faction bonuses changed too: the Dwarf cannon and the Cult's dragon are now as strong as their unit with the most stars, a Library page has a
share of the skill's strength, and at 6 the Library casts pages harder instead of silencing. Numbers in `docs/PLAN.md`.

## Part 5: more of the same, and stuns (2026-12-27)

The user saw that some upgrades still only added numbers, and asked for every unit to be read again. All 246 upgrades were read by hand. The
27 below only added a target, a summon, a bigger area or a plain stun, which the test let through. **Assumed** (builder's call): each new
ability, and that roots and stuns which are the point of the unit stay (Pack Stalker, Briar Imp, Tower, Black Knight, Trebuchet).

| Upgrade | What it does now |
| --- | --- |
| Bone Collector (2 star) | A skeleton of his that dies blocks the next attack on the most hurt ally. |
| Plague Lord (3 star) | A poisoned enemy that dies leaves a cloud that poisons. |
| Siegewright (2 star), Doomcannon (3 star) | Some shells lie unexploded until stepped on; at 3 stars one sets off the rest. |
| Steam Lord (2 star) | His machine blows up when destroyed, and throws back the enemies next to it. |
| Blastminer (2 star) | A kill makes him dig to the farthest enemy again. |
| Grand Artificer (3 star) | Each cast makes all his turrets shoot at once. |
| Anvil Thane (3 star) | Enemies bleed from his broken shields. |
| Sun Lens (3 star) | Enemies hit by two beams catch a burn that jumps on when they die. |
| Pendulum Knight (2 star) | The damage held back lands on whoever dealt it, however far. |
| Sandstorm Lord (3 star) | The falling wall sweeps enemies back. |
| Master of Djinn (3 star) | When a djinn dies he hides in its lamp, out of reach, and gains mana. |
| Lancer Primus (3 star) | Takes the shields of the enemies his pilum hits. |
| Eagle Bearer (3 star) | Raises her fallen standard again, once. |
| Warlord (2 star) | Duels the enemy leader: the two can only attack each other. |
| Ravager (2 star) | The second spin heals the allies next to him too. |
| Flying Star (3 star) | Each landing makes her dodge more, which sets off Misdirection. |
| Master of Ceremonies (3 star) | Every ally in reach attacks the enemy he swaps in. |
| Silverbolt (2 star) | His leap as a wolf silvers the target and enemies next to it. |
| Ironhide (2 star) | The ground shakes a second time, wider. |
| Moon Colossus (3 star) | As a wolf, skills no longer stop his healing. |
| Wyrm Guard (2 star) | Whoever strikes the egg must fight him. |
| Sky Lancer (2 star) | The mana he drains bursts on the enemies next to the target. |
| Valkyrie (2 star) | Her wings throw back the enemies around the ally she saves. |
| Ulfhednar (3 star) | Enraged, the next killing hit leaves him at 1 health. |
| Mother of Cats (3 star) | The enemy her cats pounce on must attack a cat, whose death curses the killer. |
| Cunning Woman (2 star) | The withering of an enemy that dies moves to the nearest one. |

The star test in `tests/distinctAbilities.test.ts` no longer counts more targets, more summons, a bigger area, a repeated step or a plain stun as a
change. `tests/newUpgrades.test.ts` plays the new ones against the star before.

## How it gets built

- One batch per faction, each its own commit: first The Unlit, then Bramble, Chess, Dream, Hourglass, Library,
  Mirror, Barrow, Cult, and last the single lines with Shieldmaiden, Wolf Rider and Silvered Sister. Mirror takes
  Silvered Sister with it.
- Many of these need new effects in `src/core`, pure and seeded. Shared ones are built once: ground that lasts
  (Ember Monk, Sandman, Bramble Heart, Bishop), damage held and released (Clock Knight, Moth, Insomniac), links
  between units (Bramble Archer, Silvered Sister), and healing redirected (Pale Cutthroat).
- Final numbers and skill names are the builder's call. Tooltips use tokens, never typed numbers.

## Acceptance criteria

- **AC-1**: No two 1 star units share a skill or passive that differs only in numbers.
- **AC-2**: In all 54 lines, the 2 star and the 3 star each differ from the star before in behaviour. A test
  compares the ability data without its numbers and fails on a repeat.
  (`tests/distinctAbilities.test.ts`; since Part 3 it covers every upgrade.)
- **AC-3**: Each new behaviour has a battle test.
- **AC-4**: `npm run power` keeps each 1 star within 0.25 of its cost peers, `npm run stars` ends with 0 rarity
  breaks, `npm run factions` stays in band, and `npm run sim -- --runs 500` stays within 3 points of its rate before
  the batch (7.6% on 2026-12-25).
- **AC-5**: `npm run check` passes after every batch, and `docs/PLAN.md` records the numbers before and after.
