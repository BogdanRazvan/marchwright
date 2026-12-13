# 0041. Sound and music

**Date**: 2026-12-01
**Status**: Accepted (built 2026-12-01)

## Summary

The game gets sound: battle effects (swings, shots, hits, crits, spells, heals, dodges, deaths, stuns),
UI sounds (clicks, coins) and music (a map track, a battle track, a boss track, victory and defeat
stings). Everything is made in code with the browser's Web Audio, so it works with no files. A drop in
folder, `public/audio/`, takes free CC0 sound files (Kenney's packs): any sound that has a file there
plays the file instead. Volume for music and effects, and a mute, sit behind a speaker button.

## Context

There was no audio at all. You asked for the mix: free packs plus sounds made here. Kenney.nl (CC0)
refuses automated downloads, so the files come by hand; the code made sounds cover every sound until
then.

## Requirements

- **AC-1**: `src/audio/` (UI layer, never imported by `src/core`): one `AudioContext`, started on the
  first click or key; master, music and effects volumes and a mute, kept per browser in
  `localStorage`.
- **AC-2**: Code made effects for every sound id: `swing`, `shoot`, `hit`, `hitMagic`, `crit`, `block`,
  `dodge`, `miss`, `cast`, `heal`, `shield`, `stun`, `death`, `click`, `coin`, `deny`. Each play
  varies its pitch a little; the same sound can't stack more than a few times at once.
- **AC-3**: Samples: `public/audio/<id>.ogg` (or `<id>_1.ogg`, `<id>_2.ogg` ...) replaces the code made
  sound for that id (a random variant each play). The list of ids and the Kenney files that fit are in
  `public/audio/README.md`.
- **AC-4**: Battle: each event the view plays sounds its effect, panned left or right by where it
  happens; skipped battles and the playback after a skip are silent.
- **AC-5**: Music, code made chiptune loops: `map` (map, prepare, shop, events), `battle`, `boss`; the
  victory or defeat sting when a battle ends. `public/audio/music_<track>.ogg` replaces a track.
- **AC-6**: UI: buttons click; a buy that spends gold plays `coin`; a refused action plays `deny`.
- **AC-7**: A speaker button (top right) opens volume sliders for music and effects and a mute.
  `npm run check` passes.

## Build plan

1. [x] Engine, settings, code made effects, sample loading. AC-1, AC-2, AC-3.
2. [x] Battle hook and panning. AC-4.
3. [x] Music tracks and stings, per screen. AC-5.
4. [x] UI sounds and the sound control. AC-6, AC-7.
