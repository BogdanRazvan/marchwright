# 0016. Distinct figures: every character gets its own build, head and garb

**Date**: 2026-11-29
**Status**: Accepted (assumed decisions below still to ratify)

## Summary

Today every one of the 152 characters is one of 9 KayKit chibi bodies, recoloured. So they all have the
same big head, nearly the same face and the same hooded top. This spec gives each character a `figure`:
its own body build (head size, leg and arm length, bulk, hunch), body parts mixed from different models,
a head built in code (skull shape, nose, brow, jaw, eyes, hair, beard, mask, headwear) and garb laid over
the body (robes, pauldrons, mantles, tabards and more). The whole roster also moves toward a grim,
gothic, inked look: adult proportions instead of chibi ones, muted and darker colours, heavier ink lines.
Built in code from the models already in the repo, so there are no new assets. The run was unattended, so
the decisions marked **Assumed** are waiting for you to confirm them.

## Context

Players can't tell units apart by shape. The 152 looks use 9 bodies (32 Knight, 29 Rogue_Hooded, 24 Rogue,
22 Barbarian, 12 Mage, 12 Skeleton_Minion, 8 Skeleton_Mage, 7 Skeleton_Rogue, 6 Skeleton_Warrior).
Hue, tone and props only recolour or re-equip the same silhouette. The recolour also turns faces blue
or red, because the head's skin swatches are caught by the cloth rule.

The user wants the characters to look very different from each other, in the direction of Darkest
Dungeon: gothic, grim, with distinct silhouettes and faces and an inked look. That is a style
direction only. No character, art or name from that game is copied.

Things the rig allows: every KayKit figure uses one rig with the same bone names. Body, arms, legs
and head are separate skinned meshes. On the five human bodies, every animation scale track is the
identity. So bones can be rescaled once and stay that way, and parts can be swapped between bodies.

## Requirements

- **AC-1**: Every character file has a `figure` in its `looks`, and every unit renders with it (the
  KayKit head is replaced by the built head, except where the figure keeps the model's own skull).
- **AC-2**: No two units in the game share a figure signature (parts, build, head shape, face,
  hair, beard, mask, headwear and garb, with colours left out). A test checks this.
- **AC-3**: Proportions are no longer chibi. The head is at most 0.7 of the KayKit head, and legs are
  at least 1.3 times the model's own.
- **AC-4**: Skin is never recoloured to the cloth hue. Hands match the face's skin tone.
- **AC-5**: The grim style applies to the whole roster: cloth colours muted and darkened, and the ink
  outline heavier.
- **AC-6**: Animations, mounts, summons, hit glow, dissolve on death, capes and hat springs still
  work. Battle results don't change (`src/core` untouched), and `npm run check` passes.
- **AC-7**: Before and after lineups of every faction are recorded, and `docs/PLAN.md` has a dated
  entry for the change.

## Options considered

### Option 1: New third party character models

Replace the KayKit bodies with a gothic pack.

**Pros**: the most realistic result per character.
**Cons**: no free pack has around 150 consistent animated characters (see PLAN.md, character art).
Adding one needs your OK on its licence, and this run was unattended.

### Option 2: Recolour and prop variety only

Spread the props and hues further.

**Pros**: cheap.
**Cons**: this is the current approach, and it is exactly what produced the complaint.

### Option 3: A figure kit built in code on the shared rig

Rescale bones per character, swap body parts between models, replace the head with one built from
primitives, and lay garb meshes over the body. All of it is data in each character file.

**Pros**: every unit can differ in silhouette and face. No new assets, no new dependencies. It keeps
every animation, and it follows the existing pattern (the jingasa is already a shape built in code).
**Cons**: built heads are simpler than sculpted ones. Garb is rigid (it follows one bone, it doesn't
bend).

## Decision

**Chosen option**: Option 3, a figure kit built in code (**Assumed**).

Each character's `looks.figure` describes its build, parts, head and garb. `src/art/figure.ts` holds the
types, the vocabulary and the signature (pure). `src/render3d/figure.ts` builds it on the model.

## Rationale

Option 3 is the only one that removes the shared silhouette and face without new assets. Every
variable is data, so tuning one character is one edit in its file, like the rest of `looks`.

## Feature design

**Data** (`looks.figure`, see `src/art/figure.ts` for the full vocabulary):

- `build`: `head` (head bone scale, 0.42 to 0.7), `legs` (leg length, 1.3 to 2.4), `torso` (1 to 1.6), `arms` (arm length),
  `bulk` (chest width), `hips` (hip width), `hunch` (forward lean of the spine, radians).
- `parts`: optional `torso`, `arms`, `legs`, each a human KayKit body, borrowed onto the figure's rig.
- `head`: `'own'` (keep the model's head, for skeletons) or a built head: `shape`, `skin`, `nose`,
  `brow`, `jaw`, `eyes`, `ears`, `hair` and `hairColor`, `beard`, `scar`, `mask`, `headwear` and
  `headwearColor`.
- `garb`: a list of pieces (`robe`, `pauldrons`, `mantle`, `tabard`, and more), each with a colour.

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Build a model | bone scales, part meshes, head, garb | `look.figure` from the character file |
| Height normalising | figure height | measured after the build, so a long leg does not shrink the figure twice |
| Hand skin | skin tone | `figure.head.skin` (or the model's own for `'own'`) |
| Grim palette | muted cloth | a fixed global grade in the recolour, `GRIM` in `src/render3d/models.ts` |

**Key invariants**: figure building never touches `src/core`. A figure is built once per model; the
only per frame work is the hunch (`pose()` after each mixer update, `unpose()` before it and before
any clip change). Long legs are lifted onto the ground by raising the armature (`standOnGround`).
Soft headwear (pointed, widebrim, mitre, feather, eboshi) hangs as a `Figure_Hat` the bone layer
wobbles, as KayKit hats did.

**Critical test scenarios**:
- Every unit has a figure, and all signatures are unique: verifies **AC-1**, **AC-2**.
- Every build is within its ranges: verifies **AC-3**.
- The existing looks, clips, rig and purity tests still pass: verifies **AC-6**.

## Build plan

1. Add the figure types, vocabulary and signature in `src/art/figure.ts`, and add `figure` to
   `CharacterLooks` and `Look3D`. Satisfies **AC-1**.
2. Build the figure on the model: strip identity scale tracks, apply the bone build, swap parts,
   build the head and garb, then normalise the height. Satisfies **AC-1**, **AC-3**, **AC-6**.
3. Skin tone for hands, the grim colour grade and heavier ink. Satisfies **AC-4**, **AC-5**.
4. Write a figure for all 152 characters. Satisfies **AC-1**, **AC-2**.
5. Tests: unique signatures, ranges, every unit has a figure. Satisfies **AC-2**, **AC-3**.
6. Lineups before and after, and the PLAN.md entry. Satisfies **AC-7**.

## Consequences

- Each character file grows by about 15 lines.
- The old look test (`body`, props and hue) is replaced by the figure signature.
- The grim grade changes how every unit looks, including their colours in battle.

## Assumed decisions (to ratify)

- Built in code (Option 3) instead of new third party models.
- How far toward Darkest Dungeon: adult proportions (head 0.42 to 0.7, legs 1.3 to 2.4 longer), stylised rather
  than realistic.
- All 152 figures in one pass.
- Evolutions in a line share a family likeness (same skin, often the same face) and change their
  gear, hair, beard or headwear, so a line still reads as one character growing.

## Follow-up

- Garb that bends (skinned robes) would read better than rigid pieces in big poses.
- Long thighs are stretched with a non-uniform bone scale, so the shin stretches a little more in
  deep knee bends (run, kick). It reads as stride today; a per figure clip retarget would remove it.
- Performance was checked at the 60 fps cap only; measure a full board with the CPU throttled, as
  in `docs/GRAPHICS.md`.
