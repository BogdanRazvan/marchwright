# 0087. A band's duel is 2v2 or 3v3

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You asked for the band on the road's duel to be 2v2 or 3v3 instead of one on one. Each band rolls its
size when you meet it; the band sends its champion and its strongest other members.

## What it does

- `places.encounter.duelSizes` (`[2, 3]` in `src/content/config.ts`) lists the sizes. Each band rolls one
  with the rest of the band (`rollBand`, stored as `duel` on the band roll).
- `duelSide` (`src/core/run/places.ts`) gives the band's side: the champion, then its other members by
  value, as many as the size (never more than the band has).
- The duel choice names them: "Duel their champion, the Frostbane, with the Sea Wolf Jarl and the
  Whaler: 3 of yours against 3". The screen marks the champion and, with a thinner red edge and
  "Duels", the members who fight beside it.
- The choice asks for that many of your units (`EventChoice.count`). The pick screen lets you choose
  them, then "Fight the duel". With fewer units than the size it shows "Needs 3 units". The action
  carries them as `eventChoose.uids`; they must all be different.
- The prize is unchanged: the champion's best item, or the duel gold. A lost duel wounds every unit
  that fought it and costs no health, as the lone duel did.
- The bot sends its strongest units when their power outweighs the band's side.

## Assumed

- Saves from before this change have no size on their band roll and keep the one on one duel.
- The prize does not grow with the size.

## Balance

`npm run sim -- --runs 200`: win rate 26.0% before, 25.5% after; act 1 cleared by 53.0% before, 54.0%
after.
