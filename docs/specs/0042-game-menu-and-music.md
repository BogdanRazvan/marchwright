# 0042. Game menu, settings and a richer score

**Date**: 2026-12-01
**Status**: Accepted (built 2026-12-01)

## Summary

A normal game menu: Esc during a run pauses and opens it (Resume, Settings, Character library, Item
recipes, Main menu, Abandon run); the title screen gets a Settings button. The settings screen holds
sound (volume, music, effects, mute), battle (starting speed, continue on its own and how long to wait,
the damage report open) and display (damage numbers, screen shake, fullscreen), all remembered per
browser and applied at once. The code made music (spec 0041) was too flat and mono: it becomes a small
medieval band in stereo with a hall reverb.

## Requirements

- **AC-1**: Esc with nothing held or open opens the menu and pauses a battle; Esc again resumes. A menu
  button sits beside the speaker. Main menu keeps the saved run (Continue on the title picks it up);
  Abandon run asks first, then deletes the save.
- **AC-2**: Settings (`src/ui/settings.ts`, `localStorage`): starting battle speed 1×/2×/4×, continue on
  its own (on, 2 to 15 seconds, default 5), damage report open, damage numbers, screen shake, plus the
  sound settings and fullscreen. A reset button restores battle and display.
- **AC-3**: Music (`src/audio/music.ts`): a lute arpeggiating the chords, a bowed string pad spread wide,
  a flute with vibrato for the tune, a held drone, bass, frame drums, war drums and a shaker; brass on
  the boss and the victory fanfare; a stereo hall reverb. Map in D dorian, battle in A aeolian, boss in
  E phrygian; victory in D major, defeat in D minor.
- **AC-4**: `npm run check` passes.

## Build plan

1. [x] Settings store and screen; menu, Esc, title button; the battle reads the settings. AC-1, AC-2.
2. [x] The band, the hall and the five scores. AC-3.
3. [x] Tests and checks. AC-4.
