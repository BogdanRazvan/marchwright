/**
 * The Coven's hex on a unit (spec 0115): a violet rune ring at its feet, one lit mark per hex stack, so the
 * count reads at a glance. A flat ground decal like the rarity ring, so it skips the ink patch as that does.
 */
import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';

/** The hex colour, also the burst's flash. */
export const HEX_COLOR = '#a45ee0';

export interface HexRing {
  readonly group: Group;
  /** Light the first `n` marks; 0 hides the ring. */
  set(n: number): void;
}

/**
 * One ring with `marks` arcs (the hex cap), sized to the unit's footprint. The same ring, in other colours
 * and sizes, shows the Legion's shield wall (spec 0116) and the orcs' rage (spec 0117).
 */
export function createHexRing(marks: number, scale = 1, color = HEX_COLOR): HexRing {
  const group = new Group();
  const inner = 0.47 * scale;
  const outer = 0.53 * scale;
  const ringMat = new MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.35,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const base = new Mesh(new RingGeometry(inner, outer, 48), ringMat);
  base.rotation.x = -Math.PI / 2;
  group.add(base);
  const markMat = new MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.95,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const arcs: Mesh[] = [];
  const step = (Math.PI * 2) / marks;
  for (let i = 0; i < marks; i++) {
    const arc = new Mesh(
      new RingGeometry(inner - 0.04, outer + 0.04, 6, 1, i * step + step * 0.2, step * 0.6),
      markMat,
    );
    arc.rotation.x = -Math.PI / 2;
    arc.position.y = 0.002;
    group.add(arc);
    arcs.push(arc);
  }
  group.position.y = 0.075;
  group.visible = false;
  return {
    group,
    set(n: number): void {
      group.visible = n > 0;
      arcs.forEach((a, i) => (a.visible = i < n));
    },
  };
}
