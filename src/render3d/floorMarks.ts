import {
  CanvasTexture,
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { GOD_COIN, TRAIT_MARKS } from '../art/traitMarks';

type Coin = 'round' | 'square' | 'star';

/**
 * A unit's faction and class painted on the board in front of it (spec 0171): the faction's round coin and the
 * class's square tile, flat on the ground, so no icon ever covers a unit. Lineup boards only.
 */
export const FLOOR_MARKS = {
  /** A mark's side, in cells. */
  size: 0.44,
  /** From the unit's middle toward the viewer, and each mark's way to the side. */
  front: 0.27,
  side: 0.24,
  /** Over the unit's disc and rarity ring. */
  y: 0.08,
  /** On the bench: small enough for its seat. */
  benchScale: 0.8,
  /** A boss's one coin (bosses have no class): larger, and to the side its escort does not stand on. */
  boss: { size: 0.6, front: 0.4, side: 0.24 },
  /** With a god's star between them (spec 0173): three in a row, still inside the cell. */
  three: { size: 0.36, front: 0.31, side: 0.32 },
  brightness: 0.82,
} as const;

/** Texture pixels per side. */
const PX = 128;

/**
 * The quarter turn that keeps the marks on the side of the cell nearest a camera at this azimuth, right way up.
 * `current` holds until the camera is well past the corner, so a small turn never flips them back and forth.
 */
export function floorMarksTurn(azimuthDeg: number, current: number): number {
  const at = (azimuthDeg - 90) / 90;
  return Math.abs(at - current) <= 0.65 ? current : Math.round(at);
}

const textures = new Map<string, CanvasTexture>();

/** The trait's icon as in `traitMarkSvg`, with a thin dark edge so its coin holds on any ground. */
function markTexture(id: string, coin: Coin): CanvasTexture | null {
  const key = `${id}:${coin}`;
  const had = textures.get(key);
  if (had) return had;
  const mark = TRAIT_MARKS[id];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PX;
  const g = canvas.getContext('2d');
  if (!mark || !g) return null;
  g.scale(PX / 48, PX / 48);
  g.beginPath();
  if (coin === 'square') g.roundRect(3, 3, 42, 42, 9);
  else if (coin === 'star') {
    for (const [x, y] of GOD_COIN) g.lineTo(x, y);
    g.closePath();
  } else g.arc(24, 24, 22, 0, Math.PI * 2);
  g.fillStyle = mark.coin;
  g.fill();
  g.strokeStyle = 'rgba(42, 31, 18, 0.75)';
  g.lineWidth = 2;
  g.stroke();
  g.translate(11, 11);
  g.scale(26 / 24, 26 / 24);
  g.fillStyle = g.strokeStyle = mark.mark;
  for (const p of mark.paths) {
    const path = new Path2D(p.d);
    if (p.line === undefined) g.fill(path, 'evenodd');
    else {
      g.lineWidth = p.line;
      g.stroke(path);
    }
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  textures.set(key, t);
  return t;
}

/**
 * The marks as one group (a unit without a class has only its faction's). For the effects scene, over the glow of
 * upgraded units, which would wash them out; the view keeps it at the unit's feet.
 */
export function createFloorMarks(
  faction: string,
  unitClass: string | undefined,
  boss = false,
  god?: string,
): Group {
  const L = boss
    ? { ...FLOOR_MARKS, ...FLOOR_MARKS.boss }
    : god !== undefined
      ? { ...FLOOR_MARKS, ...FLOOR_MARKS.three }
      : FLOOR_MARKS;
  const group = new Group();
  // Flat on the ground, read from the +x side: the mark's right is -z, its top -x.
  const lie = new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(-1, 0, 0), new Vector3(0, 1, 0));
  const marks: { id: string; coin: Coin; z: number }[] = [
    { id: faction, coin: 'round', z: unitClass === undefined && !boss ? 0 : L.side },
  ];
  if (unitClass !== undefined) marks.push({ id: unitClass, coin: 'square', z: -L.side });
  if (god !== undefined) marks.push({ id: god, coin: 'star', z: 0 });
  for (const { id, coin, z } of marks) {
    const map = markTexture(id, coin);
    if (!map) continue;
    const m = new Mesh(
      new PlaneGeometry(L.size, L.size).applyMatrix4(lie),
      new MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        // A little under white: at full white the bloom blurs the mark into its coin.
        color: new Color().setScalar(L.brightness),
      }),
    );
    m.position.set(L.front, L.y, z);
    m.renderOrder = 3;
    group.add(m);
  }
  return group;
}

/** Free the marks of a unit that leaves; the textures are shared and stay. */
export function disposeFloorMarks(group: Group): void {
  group.removeFromParent();
  for (const m of group.children)
    if (m instanceof Mesh) {
      (m.geometry as PlaneGeometry).dispose();
      (m.material as MeshBasicMaterial).dispose();
    }
}
