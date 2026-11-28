# Graphics and feel pass (2026-11-27)

What was weak, what changed, and why. Presentation only: `src/core` and battle results are untouched
(the same input still gives the same `BattleResult`).

## Research notes

- **Clarity first.** Riot's League VFX guide: effects exist to make gameplay readable; cut clutter, give
  each effect one clear focal point, and make visual impact match gameplay impact (a basic hit must not
  look like an ultimate). [Clarity in League](https://www.leagueoflegends.com/en-gb/news/dev/clarity-in-league/),
  [VFX style guide](https://nexus.leagueoflegends.com/en-us/2017/10/dev-leagues-vfx-style-guide/),
  [10 tips from it](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips).
- **Shape, colour, motion.** Tell effects apart by silhouette first (pillar vs ring vs spikes vs cloud),
  then colour, then motion. [80.lv: VFX staples](https://80.lv/articles/vfx-staples-shape-color-and-motion/).
- **Area spells telegraph on the ground** with the area's real shape, so overlapping effects stay readable.
- **Three.js techniques that fit:** additive sprites with depth writes off for glow, stretched/cylindrical
  billboards for beams and pillars, canvas-generated textures (no asset downloads), pooled meshes.
  [ICS: save-point effect](https://ics.media/en/entry/11401/),
  [three.js forum: light beam](https://discourse.threejs.org/t/light-spell-beam-as-in-harry-potter/59936).
  Libraries (wawa-vfx, three-vfx) were considered and skipped: no new dependency is needed for this set.

## Before (screenshots taken in `npm run dev`)

- **Spells all look alike.** Every one of the 33 abilities drew the same faction-coloured ring, burst and
  (single target) beam. Fireball, Frost Nova and Poison Arrow from one faction were indistinguishable.
- **Units hit alike.** A tank's shield bash, a ninja's flurry and a robot's saw all produced the same white
  slash and sparks; weight only showed on very large hits.
- **Battle HUD:** no sense of who is winning; damage numbers from simultaneous hits overlap.
- **Title screen:** static.
- **Performance:** a floor-1 fight with the CPU throttled 4x ran at 23.6 fps (p50 43 ms): no headroom.

## Plan (all built in this pass)

1. **Spell looks as data** (`src/art/spellLook.ts`, pure and unit-tested): each ability gets a _school_
   (arcane, fire, frost, poison, nature, holy, shadow, blood, tech, wind, earth) and a _delivery_ (missile,
   beam, meteor, smite, nova, ground, dash, volley, flurry, spin, guard, buff, rally, summon, veil, mark), derived
   from its effects, targeting, damage-over-time element and the caster's faction, with a few per-ability
   overrides. New abilities get a sensible look automatically.
2. **Spell effects** (`src/render3d/spellFx.ts`): new pooled primitives built from canvas textures:
   light pillars, ice/thorn/rock spikes, rune circles, smoke clouds, spinning blades, hex shield domes,
   lightning, a target mark. `src/render3d/castFx.ts` turns a spell look into a composed effect.
   Every cast also draws a rune circle in the school's colour under the caster and colours its name label.
3. **Unit feel** (`feel` in `src/art/look3d.ts`): weight set in each character file's looks, and an impact style per
   faction (holy gold, arcane, shadow, tech, nature). Heavy hitters get hit-stop, a ground thump and dust;
   light fighters get quick double cuts; impacts and deaths take the attacker's or the unit's faction colour.
4. **Battle HUD and UX:** team strength bars over the battlefield; damage numbers fan out instead of
   stacking; unit tooltips name each ability's school and shape in its battle colour ("Frost · area at
   target"); the placement board turns a little slower per pixel than the larger battle view.
5. **Title screen:** drifting embers and a warmer horizon glow.
6. **Automatic quality:** if frames run slow for a few seconds, the battle drops ambient occlusion, then
   lowers its render resolution.

## Found on the way

- **Most battle effects were invisible.** The effects scene was drawn after the ambient-occlusion pass,
  which leaves no scene depth behind, so every depth-tested particle, ring and bubble failed its depth
  test; only beams and slashes (no depth test) showed. Effects now draw straight after the scene.
- **The battle screen re-rendered 20 times a second** (progress bar state on every tick), redrawing its
  synergy panels each time. Progress and team strength now write to the DOM directly.

## Results

Frame rate in the same floor-1 fight (seed 424242, Chromium, CPU throttled 4x to stand in for a laptop):

|                                          | fps  | p50 frame | p95 frame |
| ---------------------------------------- | ---- | --------- | --------- |
| Before                                   | 23.6 | 43.0 ms   | 59.6 ms   |
| After, full quality                      | 35.6 | 27.8 ms   | 41.8 ms   |
| After, auto quality stepped down (no AO) | 45.0 | 20.8 ms   | 38.9 ms   |

Unthrottled on the dev machine (Radeon RX 9070) both run at the 60 fps display cap.

## Left for later

- Spell missiles are the existing orb sprite; a per-school projectile mesh (a real fireball, an ice shard)
  would sell them further.
- Movement could carry weight too (heavy units kicking up dust as they walk).
- No sound; this pass was visuals only.

# Character pass (2026-11-28)

Spec: [0001](specs/0001-character-detail-reactions.md). Presentation only: `src/core` is untouched, and
only the existing KayKit models are used.

## What changed

- **Hit reactions are planned per blow** (`src/art/reaction.ts`, pure and unit-tested): each damage event
  gets a tier from its share of max health, the attacker's weight and its cause. A _graze_ (small
  blows, damage ticks) is a bone flinch only, so a flurry never restarts a clip; a _hit_ plays `Hit_A`;
  a _heavy_ blow plays `Hit_B`, shoves further, shakes the struck body and stalls the fight a beat; a
  _guard_ (a shield took it all) plays `Block_Hit` with a shield ripple; the _kill_ hits hardest.
- **Reactions are directional.** The flinch, the knockback and the whole-body tilt push away from the
  source in the unit's own frame, so a blow from the side tips the body sideways. A damage tick
  hunches the body instead of pushing it.
- **A bone layer over the clips** (`src/render3d/bodyRig.ts`): damped springs on the spine, chest and
  head give each flinch a crisp snap with a little overshoot, the head lagging a beat behind the torso.
  The same layer turns heads toward what each unit watches (its target, or whoever just hit it), coils
  and unwinds the chest through melee strikes, sways stunned units, shivers frozen ones and breathes
  the chest at rest. Capes swing on their own slow spring (trailing a run, swinging on turns and blows);
  tall hats wobble.
- **The struck side glows**, after a one-frame white pop, in the blow's colour: the attacker's faction
  impact colour, the spell's school, or the element of a damage tick. It replaces the whole-body red
  fade. Burning units flicker; frozen units stay icy and their idle slows.
- **Deaths follow the killing blow:** struck from the front, `Death_A` throws the body back; from
  behind, or with no blow (a damage tick, overtime), `Death_B` crumples it forward. The body turns so it
  falls straight away from its killer, then dissolves along a noise field with a glowing edge in its
  faction colour, shedding embers, instead of sinking through the floor. The ink outline dissolves with it.
- **Dodges step away from the attacker** (`Dodge_Left`, `Dodge_Right` or `Dodge_Backward`).
- **Painted detail:** a crease (concave) and ridge (convex) value is baked per vertex once per geometry
  at load. Folds and belts sit in shadow; plate edges, brims and buttons catch a painted highlight.
- **Idle loops** start at a per-unit phase and run a few percent faster or slower (seeded by unit id).

## Performance

Measured with a scripted Chromium run of the first floor 1 battle (seed 424242), CPU throttled 4x,
automatic quality pinned at full, uncapped frame rate. Old and new builds were run alternately, 8
times each, and the medians compared (this machine's numbers differ from the table above).

|                  | fps  | main-thread work per frame |
| ---------------- | ---- | -------------------------- |
| Before this pass | 35.7 | 23.6 ms                    |
| After this pass  | 34.9 | 24.1 ms                    |

The difference (about 2%) is inside run-to-run noise (single runs ranged 31.9 to 37.3 fps). A
per-section profile puts the new per-frame JavaScript (bone layer, shading inputs) at about 0.1 ms per
frame at 4x throttle. It is cheap because there are no new draw calls, meshes or textures. The
crease bake runs once per geometry at load, and the hit glow and dissolve are shader inputs shared by a
unit's materials. The old per-frame hex string parse for every material's emissive colour is gone.
