# Sound files (spec 0041)

Every sound in the game is made in code and works without files. To use a recorded sound instead, put
the file in this folder and list it in `sounds.json`, by sound id:

```json
{
  "hit": ["impactPunch_heavy_000.ogg", "impactPunch_heavy_001.ogg"],
  "coin": "handleCoins.ogg",
  "music_battle": "battle_theme.ogg"
}
```

A list plays a random one each time (a little pitch variation is added). A sound with no entry keeps its
code made version. Use `.ogg` or `.mp3`. Only use files whose licence allows it: CC0 needs no credit;
CC-BY needs a credit line in the main README.

## Sound ids

| id         | when it plays          | Kenney CC0 files that fit (kenney.nl)                                 |
| ---------- | ---------------------- | --------------------------------------------------------------------- |
| `swing`    | a melee attack starts  | RPG Audio: `knifeSlice*`                                              |
| `shoot`    | a bow or crossbow shot | Impact Sounds or RPG Audio: `drawKnife*` (pitched), or any bow twang  |
| `hit`      | a physical hit lands   | Impact Sounds: `impactPunch_medium_*`, `impactPlate_light_*`          |
| `hitMagic` | a magic hit lands      | Sci-fi Sounds: `laserSmall_*`, or Impact Sounds `impactGlass_light_*` |
| `crit`     | a critical hit         | Impact Sounds: `impactPunch_heavy_*`                                  |
| `block`    | a blocked blow         | Impact Sounds: `impactMetal_heavy_*`                                  |
| `dodge`    | a dodge                | RPG Audio: `cloth*`                                                   |
| `miss`     | a missed swing         | RPG Audio: `cloth*` (quieter)                                         |
| `cast`     | an ability is cast     | Interface Sounds: `maximize_*`, `confirmation_*`                      |
| `heal`     | a heal lands           | Interface Sounds: `confirmation_*`                                    |
| `shield`   | a shield goes up       | Interface Sounds: `glass_*`                                           |
| `stun`     | a unit is stunned      | Interface Sounds: `glitch_*`, `pluck_*`                               |
| `death`    | a unit falls           | RPG Audio: `dropLeather`, Impact Sounds `impactWood_heavy_*`          |
| `click`    | a button               | Interface Sounds: `click_*`                                           |
| `coin`     | gold spent             | RPG Audio: `handleCoins*`                                             |
| `deny`     | an action refused      | Interface Sounds: `error_*`                                           |

## Music ids

| id              | when it plays                             |
| --------------- | ----------------------------------------- |
| `music_map`     | the map, preparing, shops, events (loops) |
| `music_battle`  | a fight (loops)                           |
| `music_boss`    | the boss fight (loops)                    |
| `music_victory` | a battle won (once)                       |
| `music_defeat`  | a battle lost (once)                      |

Kenney's "Music Jingles" pack has short stings that fit victory and defeat. For looping tracks, the
CC0 music on opengameart.org (filter by licence) works.
