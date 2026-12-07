# 0093. The act's arena on its map

**Date**: 2026-12-07
**Status**: Accepted

## Summary

An act's elites and boss fight in one special arena (`actArena`): a temple court with torii gates, a
keep, a cathedral, an ember pit, an old glade or a frost hall. Nothing on the act map showed that place,
so the boss fight seemed to happen somewhere off the map. You asked for that location to stand near the
boss on the map.

## What it does

- `src/ui/mapArenas.ts` draws each act arena as a map landmark in the map's ink style, at 1.5 times the
  small landmarks' size, with its name: Temple Court, The Keep, The Cathedral, The Ember Pit, The Old
  Glade, Frost Hall.
- `sceneryInput` takes the act's arena; `drawScenery` places its landmark first, on the nearest free spot
  around the boss (above or below it, then further back along its roads), so it nearly always finds room.
- The fight's land (`landAround`) reads the same drawing, so the land around every place still matches
  the map.

## Assumed

- Only beside the boss: every elite of the act fights in the same arena, and a landmark by each elite
  would crowd the map.
- The land arenas (spring, summer, autumn, winter fields) are the map itself and get no landmark.

## Tests

`tests/mapArenas.test.ts`: every arena an act can use has a drawing; it is drawn at most once and on at
least 10 of 12 maps; with no arena the map has none; the boss fights in the arena the map shows.
