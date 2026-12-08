/**
 * The siege catapult's stone (spec 0104): one mesh for the stone resting in the cup and the one in the
 * air, so the stone you see loaded is the stone that flies. The effects scene that draws shots has no
 * lights, so the stone's light is baked into its face colours and it looks the same in both scenes.
 */
import { BufferAttribute, Color, DodecahedronGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';

/** The stone's radius in world units: a clear lump, about a fifth of a cell across. */
export const BOULDER_RADIUS = 0.14;

const STONE = new Color('#a29d92');
/** Where the baked light comes from: high, from the camera's side. */
const LIGHT = new Vector3(0.4, 1, 0.6).normalize();

/** A rough grey stone with flat faces, each lit by the baked light (dark facets underneath). */
export function boulderMesh(): Mesh {
  const geo = new DodecahedronGeometry(BOULDER_RADIUS, 0);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  const n = new Vector3();
  const tone = new Color();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(b.clone().sub(a)).normalize();
    // A face's normal can come out flipped: the one pointing away from the middle is the outside.
    if (n.dot(a.clone().add(b).add(c)) < 0) n.negate();
    const lit = 0.42 + 0.58 * Math.max(0, n.dot(LIGHT));
    tone.copy(STONE).multiplyScalar(lit);
    for (let k = 0; k < 3; k++) tone.toArray(colors, (i + k) * 3);
  }
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  const m = new Mesh(geo, new MeshBasicMaterial({ vertexColors: true }));
  m.castShadow = true;
  return m;
}
