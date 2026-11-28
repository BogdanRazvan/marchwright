# Review, raz-modex/main (commit b8dfc33), 2026-11-28

**Reviewed by**: Claude Sonnet 5.5 (author on Claude Opus 5.5)
**Scope**: 24 files (horse, bow and spear assets; mounts and extra weapons in the renderer; five templar looks; tests; docs)
**Verdict**: Approved with minor fixes (all applied in the follow-up commit)

## Summary

Spec [0005](../specs/0005-horse-bow-spear.md). No important defects. The reviewer checked these and found them
sound:

- `MountRig`'s fades, enabled flags and clamp-on-death;
- disposal (the shared horse geometry, the extra glTFs and the horse material are never disposed);
- the per-body seated clips shared across instances;
- skeleton binding of the merged horse mesh;
- `BodyRig` and `findWeapon` on the mounted root;
- the outline `objScale`.

## Findings and outcomes

### 🟡 A mounted unit's height counted the spear, `src/render3d/models.ts` (`seatOnMount`)

The mounted height came from the bounds of every visible mesh, so the Scout's upright spear set it. Its
health bar, hit points and roster card size followed the spear tip.

**Fixed**: the height now counts the bodies and headgear only (`figureMesh` in `mount.ts`), and a test
covers it.

### 🟡 Library viewer: a clip cutting a death short left the horse dead, `src/render3d/UnitViewer.ts`

The finished event of an interrupted death was ignored, so `revive()` never ran.

**Fixed**: any clip but a death revives the horse first. `revive()` does nothing on a horse that is alive.

### 🟡 Library viewer: the horse keeps galloping after a one-shot started from Run

**No change**: this is intended. After a one-shot the viewer returns to its base loop, which is still
Run, as on-foot units do. The horse keeps the gait of that base.

### 🟡 A failed horse merge cached a geometry without colours, `src/render3d/models.ts` (`oneMeshHorse`)

**Fixed**: when the parts can't merge, they are kept as they are (with a warning) and nothing is cached.

### 🟡 Test gaps, `tests/gear.test.ts`

**Fixed**, with new tests for:

- the death action running, and blows ignored while dead or moving;
- a gait change cutting a flinch short, and revive clearing the death weight;
- the merged horse: one mesh, the same skeleton, vertex colours, coat and mane;
- `horseColour`;
- the coat and mane part names present in `Horse.glb`;
- the seat's thighs pointing down and out to their own side.

### ⚪ `seatTracks` left the first rider of each body posed in the seat

**Fixed**: it puts the bones back afterwards. The seat is measured by playing the seated idle.

### ⚪ `skinnedBox` doc said "parent's frame"

**Fixed**: it now says world space, and that it is for building a model, not for every frame.
