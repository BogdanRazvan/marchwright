# Review, raz-modex/main (commit 010b1c1), 2026-11-28

**Reviewed by**: Claude Sonnet 5.5 (author on Claude Opus 5.5)
**Scope**: 17 files (horse reshape, repaint and tack in `src/render3d/horse.ts`; `MountRig` motion; battle view turning; tests; docs)
**Verdict**: Approved with minor fixes (all applied in the follow-up commit)

## Summary

Spec [0006](../specs/0006-horse-look-and-motion.md). No important defects. The reviewer checked the GLB's
skin data and confirmed that these hold:

- the bind-space math (the inverse bind matrices are in mesh space, the same space as the geometry);
- the skin attribute types the tack copies;
- the weld tolerance;
- that no clip scales a bone;
- the rider-follow ordering;
- the fall timing across pauses and hit-stops;
- disposal of the shared geometry.

## Findings and outcomes

- 🟡 **Shape cache key missed `trim`** (`horse.ts`). **Fixed**: the key now includes the trim.
- 🟡 **Paces against the unsquashed length.**
  - The paces were measured on the squashed horse, so they were self-consistent, but they would break if
    the build changed.
  - **Fixed**: the rig now gets the real (squashed) length, and the paces are re-expressed against it
    (walk 0.49, gallop 1.72).
  - The spec's length is corrected to 1.33 cells.
- 🟡 **The rider's turn decomposed through the squash** (`mount.ts`). The horse's non-uniform scale sheared
  the extracted rotation. **Fixed**:
  - the turn comes from the bone chain below the squashed node (uniform scales only), then that node's own
    turn;
  - the position still uses the full matrix;
  - a test with a squashed parent covers it.
- 🟡 **Idle seed from a global counter** (`models.ts`). **Fixed**: the battle reseeds each horse by unit id
  (`MountRig.reseed`), so replays idle alike. A test covers it.
- 🟡 **No hysteresis between walk and gallop.** **Fixed**: it gallops from 1.2 cells a second and walks
  again below 1.0. A test covers it.
- 🟡 **Fades fighting.**
  - After a flinch the next idle variant could start at once.
  - `die()` faded out only the current loop.
  - **Fixed**: a whole idle cycle passes before the next variant, and death fades out every playing action.
    A test covers it.
- 🟡 **Weak tests.**
  - The tack test checked only one vertex's bone.
  - The seat check was circular.
  - **Fixed**: every tack vertex must hang wholly on the saddle bone, and the seat's bone-local position is
    asserted numerically.
- ⚪ **Bone axis from the first child.** **Fixed**: the axis is taken toward the child lying most along the
  bone's +y.
