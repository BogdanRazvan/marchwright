# 0051. Skill text: headlines and keyword lines

**Date**: 2026-12-02
**Status**: Accepted (headlines removed 2026-12-22: the text and its `headline` field are gone, the keyword lines stay)

## Summary

Every unit ability and passive gets a bold headline of two to four words and one short line in which each
effect is a typed keyword: an icon, a colour and the word together (never colour alone). The long sentences
go. You picked this mix (options F and H) from the comparison page
(https://claude.ai/artifact/7meohWhaneQeFx262Dr9nf). Faction traits and items keep their text for now.

## Requirements

- **AC-1**: `AbilityDef` and `PassiveDef` gain `headline: string` (2 to 4 words, no numbers). Every unit's
  ability and passive has one (player units, summons, bosses); content validation fails without it.
- **AC-2**: Descriptions are one short line (at most about 110 characters once tokens resolve) that may
  contain keyword marks `[kind:text]`, `kind` one of `dmg` ✖ red, `magic` ✦ violet, `frost` ❄ blue, `burn`
  🔥 orange, `poison` ☠ green, `heal` ✚ green, `shield` ⛨ steel, `stun` ⚡ yellow, `buff` ▲ gold, `time` ⏱
  plain. `text` holds the words and may hold `{...}` tokens; it never holds `]`. Numbers still come from tokens.
- **AC-3**: One UI component renders a skill: the name line as today, the headline in bold, then the line
  with each mark as icon plus word in its colour (contrast 4.5:1 on the card). Used in the unit card and
  tooltip (`src/ui/components/info.tsx`) and the library inspector (`src/ui/components/UnitInspector.tsx`).
  The icon is `aria-hidden`; the word carries the meaning.
- **AC-4**: A test checks every unit: headline present, 2 to 4 words; description resolves with no `{`, `}`;
  every mark's kind is known; the resolved plain line is at most 120 characters.
- **AC-5**: All 131 texts rewritten to the format, with the same facts as today (numbers from tokens).

## Decision

Headline field on the data; keyword marks inside the existing description, parsed by the UI. Plain text
places (tests, the history tool) strip the marks to their words.

## Build plan

1. `headline` fields, the mark syntax, a `plainSkill()` helper in `src/core/text.ts`, validation; satisfies
   **AC-1**, **AC-2**.
2. The `SkillText` component and its two call sites; satisfies **AC-3**.
3. Rewrite all texts; the test; satisfies **AC-4**, **AC-5**.

## Assumptions to ratify

- The kinds and colours above; marks and summons use plain bold (no kind).
