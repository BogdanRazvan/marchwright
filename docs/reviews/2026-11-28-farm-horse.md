# Review, raz-modex/main (commit 201edf6), 2026-11-28

**Reviewed by**: Claude Sonnet 5.5 (author on Claude Opus 5.5)
**Scope**: 11 files (the Quaternius LowPoly Animated Animals horse swapped in; rig names, relative sizes, optional clips, paces; tests; docs)
**Verdict**: Approved with minor fixes (all applied in the follow-up commit)

## Summary

Spec [0007](../specs/0007-farm-horse.md). No blocking defect. The reviewer loaded the committed GLB and
confirmed these hold:

- every bone name `horse.ts` uses exists, and nothing still refers to the old rig;
- the clips target only horse nodes, none shared with a KayKit rig;
- `height()`, `dominant()`, the hoof rule and the barrel and knee thresholds;
- `MountRig`'s handling of the missing clips;
- the licence text.

## Findings and outcomes

- 🟡 **No gait kept pace between about 0.45 and 0.86 cells a second.**
  - The walk topped out at 2.6x and the gallop bottomed out at 0.5x, so feet over-strode in the canter
    band.
  - **Fixed**: the walk may run up to 3.6x, the gallop down to 0.28x, it canters from 0.6 and walks again
    below 0.5. A test covers the thresholds.
- 🟡 **The "eyes" rule painted the nostrils and the forelock.** The model has no eye vertices in the mane
  part. **Fixed**:
  - only head vertices toward the nose (the nostrils) stay dark;
  - the forelock takes the mane's colour;
  - the comment and spec say so.
- 🟡 **Tests didn't exercise the real model.** **Fixed**:
  - a test dresses the real `Horse.glb`: one mesh, the blanket on, dark hooves only at the bottom of the
    legs, dark nostrils only down the face, a light poll, and the seat up on the back;
  - the colour test now covers the coat and mane parts the model has.
- ⚪ **The merged mesh was named like a GLB node (`Horse`).** **Fixed**: it is `HorseBody`.
- ⚪ **The stride phase was copied between Walk and Run as if both started on the same foot.** **Fixed**:
  - each clip's front-left touchdown was measured (45% of the walk, 52% of the run, `HORSE_STRIDE`);
  - a gait change lines them up;
  - a test covers it.
