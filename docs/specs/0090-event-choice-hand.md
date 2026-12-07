# 0090. Event choices as a hand of cards

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You picked option J (with the Barred stamp) from the event screen redesigns: an event's choices are a
fanned hand of cards. It applies to every screen built on events: wayside events, the band on the road,
the prisoner, quests, bounties, the caravan, the watchtower and the hoard.

## What it does

- The event opens as a dialog over the act map: the map fills the window behind it, dimmed and
  blurred by an overlay and closed to clicks (`inert`); the game's top bar gives way to the map's own
  status, as on the map screen. The dialog is see-through paper (75%, blurred) so the
  map shows behind it; its small red and brown words are a shade deeper to keep their contrast.
- The dialog centres the title and the text; what the place rolled (the band, the caged unit) stands
  under them above the cards. A band shows as equal tiles in three labelled groups split by thin rules:
  "Fights the duel" (the champion first, a red Champion pill on its medal, its duelists ringed in red),
  "The rest of the band", and "Would join you" or "Offers in trade" (a dashed ring). Each figure stands on
  a round paper medal with its items as small icons at the medal's foot, its name and stars below.
- Each choice is a card (`ChoiceHand`, `src/ui/components/ChoiceHand.tsx`): a kind word and icon on top
  (Fight, Pay, Join, Blood, Quest, Bounty, Cart, Scout, Take, Leave), the act as its title, what
  happens below, and tags at its foot: the bracketed cost or need, the gold it spends, and a duel's
  wound risk.
- A trait the choice needs on your board shows as a "Needs" row of that trait's icons (one per unit
  needed) and "on your board", with a check when met; its bracketed words drop from the tags.
- A duel's wound risk is an "If you lose" row the same shape as the reward row, red-edged, with a "!" mark,
  right under the reward; not a tag.
- `choiceCard` (`src/ui/eventCards.ts`) reads the title, detail and tag from the existing label
  ("Act (cost or need): what happens"); a duel's "Duel their champion, the Frostbane, with ..." keeps
  "Duel their champion" as the title. No content changed.
- Clicking a card lifts it out of the fan and shows a Play button under it ("Play: pick 3" for a duel).
  Nothing happens on a misclick. A barred card lifts too, to read it, but has no Play button.
- A card that wins something shows it in a gold-edged reward row, "If you win" on a fight and "You get"
  otherwise: the gold with the coin, the item with its icon and name, or the unit with its portrait. A band
  fills it from `EventChoice.reward`: the duel takes the champion's best item (or `duelGold`), the band
  fight a battle's gold (`winGold`) times `fightMult`, a join or trade the unit offered.
- After a choice, its result line is followed by what it came to, in the same rows: "You got" (the fight's
  gold and item from `EventPhase.spoils`, the unit that joined) and "You paid" or "It cost you" (gold paid,
  health lost, a duel's wounds). A prisoner's choices carry the freed unit as their reward too.
- Hovering a card makes it grow and shrink slowly in place (to 105% and back over 2.4 s); it does not
  lift. With reduced motion it only darkens its edge.
- Left alone for 5 seconds (no pointer over the hand, nothing lifted), the first playable card grows
  and shrinks in a slow loop to show where to start. Moving the pointer over the hand stops it and
  restarts the clock. With reduced motion it only gets a dark edge.
- A card you can't play is stamped Barred in red across its face and fades, all but its reason, which
  stays sharp on a strip at the card's foot. Lifting it shows a Barred button that does nothing.
- "Walk away" appears under the hand when every card is barred, as before. The duel picker and the result
  with Continue are unchanged.

## Assumed

- Card titles come from the labels; a test keeps every event's title at 32 characters or fewer.
- The fan tilts each card 2° per step from the middle; reduced motion drops the lift animation.
