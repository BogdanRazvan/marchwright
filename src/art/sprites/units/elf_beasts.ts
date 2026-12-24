/**
 * The Beastcaller's and the Lord of the Hunt's boars, made from the wild boar's drawings so the line moves alike.
 */
import { tones } from '../build';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpriteKey, SpritePart, SpriteRole } from '../types';
import { wildBoar } from './wild_boar';

type Keys = Readonly<Record<string, SpriteKey>>;

const mapFrames = (
  def: SpriteDef,
  f: (x: SpriteFrame, role: SpriteRole) => SpriteFrame,
): SpriteDef['anims'] =>
  Object.fromEntries(
    (Object.entries(def.anims) as [SpriteRole, SpriteAnim][]).map(([role, a]) => [
      role,
      { ...a, frames: a.frames.map((x) => f(x, role)) },
    ]),
  ) as unknown as SpriteDef['anims'];

/** Room above and around a boar for the taller ones. */
const ROOM = 8;

/**
 * A boar grown heavier: `grow` more rows of flank, and a ridge of spines `spines` high on its back.
 * The added height lifts everything but the legs.
 */
export function boar(unit: string, keys: Keys, grow: number, spines: number): SpriteDef {
  const body = (p: SpritePart): SpritePart => {
    const w = p.rows[0]?.length ?? 0;
    const belly = 12;
    const rows = [
      ...p.rows.slice(0, belly),
      ...new Array<string>(grow).fill(p.rows[belly] ?? ''),
      ...p.rows.slice(belly),
    ];
    const ridge = Array.from({ length: spines }, (_, i) =>
      Array.from({ length: w }, (_, x) => {
        if (x < 12 || x > 30) return '.';
        // Spines raked back, narrowing to a point.
        const k = (x - i + 40) % 4;
        return k === 0 ? 'd' : k === 1 && i > 1 ? 'e' : '.';
      }).join(''),
    );
    // The spines overlap the bristles: `spines` rows of them, the last two over the first body rows.
    const over = rows.map((r, y) =>
      y < 2 ? [...r].map((c, x) => (c === '.' ? (ridge[spines - 2 + y]?.[x] ?? '.') : c)).join('') : r,
    );
    return { id: p.id, rows: [...ridge.slice(0, Math.max(0, spines - 2)), ...over] };
  };
  const rise = Math.max(0, spines - 2);
  return {
    ...wildBoar,
    unit,
    keys: { ...wildBoar.keys, ...keys },
    parts: wildBoar.parts.map((p) => (p.id === 'boar_body' ? body(p) : p)),
    size: { w: wildBoar.size.w, h: wildBoar.size.h + ROOM },
    anchor: { x: wildBoar.anchor.x, y: wildBoar.anchor.y + ROOM },
    anims: mapFrames(wildBoar, (f) => ({
      ...f,
      parts: f.parts.map((q) => {
        if (q.part === 'boar_body') return { ...q, y: q.y + ROOM - grow - rise };
        return q.part.startsWith('boar_head') ? { ...q, y: q.y + ROOM - grow } : { ...q, y: q.y + ROOM };
      }),
    })),
  };
}

/** Red haired, with a pale ridge down its back. */
export const tuskedBoar = boar(
  'tusked_boar',
  { ...tones('horseChestnut', 'abcr'), ...tones('cloth', 'def') },
  2,
  4,
);

/** Black, spined, with gold on its tusks and fire in its eyes. */
export const direBoar = boar(
  'dire_boar',
  { ...tones('darkSteel', 'abcr'), ...tones('rust', 'def'), ...tones('gold', 'wv') },
  4,
  6,
);
