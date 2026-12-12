/**
 * The djinn (spec 0114): a bare chested spirit that grows with its master's stars, its legs a wisp of
 * smoke that rises from the ground. Built on the wrestler's builds (sumo, sumo2, sumo3 for the bigger
 * djinn) with bare hands: the belly becomes a sculpted chest, the near arm a thick one with a gold bracer,
 * the far arm hangs past the chest, every leg pose becomes a smoke tail that sways from frame to frame, and
 * the fallen djinn is a drifting cloud. A topknot in a gold ring, pointed ears, a gold earring and a goatee.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpritePart, SpriteRole } from '../types';

/** Leg parts that become smoke. */
const LEG = /^(legs(_\w+)?|run\d)$/;
/** Room each side of the legs' width for the tail to sway and curl. */
const TAIL_PAD = 5;

function raster(id: string, w: number, h: number, ink: (x: number, y: number) => string): SpritePart {
  return {
    id,
    rows: Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => ink(x, y)).join('')),
  };
}

/**
 * A smoke tail `h` tall for legs `w` wide: thick under the sash, it narrows as it falls, sways by `phase` and
 * comes to a point. Drawn as a brush along a path, with a band of light winding round it.
 */
function tail(w: number, h: number, phase: number): SpritePart {
  const W = w + TAIL_PAD * 2;
  const r0 = w * 0.4;
  const pts: { x: number; y: number; r: number }[] = [];
  const fall = h - 1;
  for (let i = 0; i <= 60; i++) {
    const s = i / 60;
    pts.push({
      x: W / 2 - 1 - 4 * s + 2.4 * Math.sin(s * 3.5 + phase * 1.6) * s * s,
      y: s * fall,
      r: r0 * (1 - s) ** 1.5 + 0.6,
    });
  }
  return raster(`smoke_${w}_${h}_${phase}`, W, h, (x, y) => {
    let best: (typeof pts)[number] | null = null;
    let bd = Infinity;
    for (const p of pts) {
      const d = Math.hypot(x - p.x, y - p.y) - p.r;
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (!best || bd > 0) return '.';
    const u = (x - best.x) / Math.max(1, best.r);
    // One band of light winding round the smoke, a lit left side, a dark right side.
    if (y < fall * 0.7 && Math.abs(y - 3 - phase - (x - best.x) * 0.6) < 0.5) return '1';
    if (u < -0.45) return '1';
    if (u > 0.75) return '4';
    return u > 0.25 ? '3' : '2';
  });
}

/** The fallen djinn: a low cloud. */
const PUFF = raster('smoke_puff', 26, 9, (x, y) => {
  const e = ((x - 13) / 12.5) ** 2 + ((y - 6) / 4) ** 2;
  const bump = ((x - 8) / 5) ** 2 + ((y - 3) / 3) ** 2;
  const bump2 = ((x - 16) / 6) ** 2 + ((y - 2.5) / 3) ** 2;
  if (e > 1 && bump > 1 && bump2 > 1) return '.';
  return y < 3 ? '1' : y < 6 ? '2' : x > 15 ? '4' : '3';
});

/**
 * A djinn's torso in place of the wrestler's belly, on the same canvas so the head still meets it: rounded
 * shoulders, two lit pectorals over a dark fold, a row of abdominals down a centre line, a waist that narrows
 * to the sash, a sash knot with its ends hanging into the smoke, and the first of the smoke below. Lit from
 * the top left in the tabard letters (T light to X dark), the sash in the garb letters.
 */
function chest(src: SpritePart): SpritePart {
  const w = src.rows[0]?.length ?? 25;
  const h = src.rows.length;
  const top = src.rows.findIndex((r) => /[PQRS]{4}/.test(r));
  const cx = w * 0.46;
  const shoulder = w * 0.47;
  const waist = w * 0.27;
  const half = (y: number): number => {
    if (y === 0) return shoulder - 3;
    if (y === 1) return shoulder - 1;
    const t = y / Math.max(1, top - 1);
    return t < 0.4 ? shoulder : shoulder - (shoulder - waist) * ((t - 0.4) / 0.6);
  };
  const pecY = top * 0.27;
  const pecR = [shoulder * 0.46, top * 0.17] as const;
  const absTop = Math.round(top * 0.52);
  return raster(src.id, w, h, (x, y) => {
    if (y >= top && y < top + 3) {
      // The sash, with a knot on the near side and its two ends hanging below.
      const hw = waist + 1;
      const d = x - cx;
      if (Math.abs(d) > hw) return '.';
      if (d < -hw + 3) return y === top + 1 ? 'S' : 'Q';
      return d < -hw * 0.3 ? 'P' : d < hw * 0.3 ? 'Q' : d < hw * 0.75 ? 'R' : 'S';
    }
    if (y >= top + 3) {
      const hw = waist - (y - top - 2) * 1.2;
      const d = x - cx + 1;
      if (Math.abs(d) > hw) return '.';
      return d < -hw + 1 ? '1' : d > hw - 1.5 ? '4' : '2';
    }
    const hw = half(y);
    const d = x - cx;
    if (Math.abs(d) > hw) return '.';
    const u = d / hw;
    if (y <= 1) return u > 0.6 ? 'V' : 'U';
    // Pectorals: a lit top left, a mid body and a dark fold beneath.
    for (const side of [-1, 1]) {
      const px = cx + side * shoulder * 0.47;
      const e = ((x - px) / pecR[0]) ** 2 + ((y - pecY) / pecR[1]) ** 2;
      if (e <= 1) {
        if (y - pecY > pecR[1] * 0.55) return 'V';
        if (x - px < 0 && y - pecY < 0) return side < 0 ? 'T' : 'U';
        return side < 0 ? 'U' : 'V';
      }
      if (e <= 1.7 && y > pecY) return 'X';
    }
    if (Math.abs(d) < 0.6 && y < absTop) return 'V';
    // Abdominals: blocks either side of the centre line, two to a row.
    if (y >= absTop && Math.abs(d) < hw * 0.55) {
      if (Math.abs(d) < 0.6) return 'X';
      const r = (y - absTop) % 4;
      if (r === 3) return d < 0 ? 'V' : 'X';
      if (r === 0 && d < 0) return 'T';
      return d < 0 ? 'U' : 'V';
    }
    if (u > 0.78) return 'X';
    if (u < -0.82) return 'T';
    return u < 0 ? 'U' : 'V';
  });
}

/**
 * The near arm, thicker than the wrestler's: a round shoulder, a bicep, a gold bracer and a fist, on the
 * same 14 rows so the fist sits where the old hand did.
 */
const ARM_NEAR: SpritePart = {
  id: 'arm_near',
  rows: [
    '.ABBBCo',
    'ABBBBCo',
    'ABBBBCo',
    'ABBBBCo',
    '.ABBBCo',
    '.ABBBCo',
    '..ABCDo',
    '..ABCDo',
    '..YYYZ.',
    '..YYZZ.',
    '..ABCD.',
    '..kllm.',
    '..llmm.',
    '...mm..',
  ],
};

/** Gold cuffs: two rows of the bare arm (drawn in the armour letters), just above the hand, turn gold. */
function cuffed(src: SpritePart): SpritePart {
  const skin = /[ABCD]/;
  const rows = src.rows.map((r, y) => ({ r, y })).filter(({ r }) => skin.test(r));
  const last = rows.at(-1)?.y;
  if (last === undefined || rows.length < 6) return src;
  const cuff = new Set([last - 3, last - 2]);
  return {
    id: src.id,
    rows: src.rows.map((r, y) =>
      cuff.has(y) ? r.replace(/[ABCD]/g, (c) => (c === 'A' || c === 'B' ? 'Y' : 'Z')) : r,
    ),
  };
}

function genie(k: KitUnit): SpriteDef {
  const base = humanoid({ ...k, spirit: true });
  const def = {
    ...base,
    parts: base.parts.map((p) =>
      p.id.startsWith('torso_sumo')
        ? chest(p)
        : p.id === 'arm_near'
          ? ARM_NEAR
          : p.id.startsWith('arm_')
            ? cuffed(p)
            : p,
    ),
  };
  const parts = new Map(def.parts.map((p) => [p.id, p]));
  const extra = new Map<string, SpritePart>([[PUFF.id, PUFF]]);
  const anims = Object.fromEntries(
    (Object.entries(def.anims) as [SpriteRole, SpriteAnim][]).map(([role, a]) => [
      role,
      {
        ...a,
        frames: a.frames.map((f, i): SpriteFrame => {
          const torso = f.parts.find((q) => q.part.startsWith('torso_sumo'));
          const tw = torso ? (parts.get(torso.part)?.rows[0]?.length ?? 0) : 0;
          return {
            ...f,
            parts: f.parts.flatMap((q) => {
              if (q.part.startsWith('heap_')) {
                const heap = parts.get(q.part);
                const h = heap?.rows.length ?? 0;
                return [{ ...q, part: PUFF.id, y: q.y + h - PUFF.rows.length }];
              }
              // The wider head and arm keep their centre.
              if (q.part === 'head') return [{ ...q, x: q.x - 1 }];
              if (q.part === 'arm_near') return [{ ...q, x: q.x - 2 }];
              // The far arm hangs or rises past the broad chest instead of hiding behind it.
              if (torso && (q.part === 'arm_rest' || q.part === 'arm_up')) {
                return [{ ...q, x: Math.max(q.x, Math.round(torso.x + tw * 0.93) - 2) }];
              }
              if (!LEG.test(q.part)) return [q];
              const legs = parts.get(q.part);
              const w = legs?.rows[0]?.length ?? 18;
              // Down to the legs' lowest drawn row (the run frames leave rows empty under the feet).
              const rows = legs?.rows ?? [];
              let h = rows.length || 13;
              while (h > 1 && !/[^.]/.test(rows[h - 1] ?? '')) h--;
              const tw2 = Math.min(w, 18);
              const smoke = tail(tw2, h, i % 4);
              extra.set(smoke.id, smoke);
              return [{ ...q, part: smoke.id, x: q.x + Math.floor((w - tw2) / 2) - TAIL_PAD }];
            }),
          };
        }),
      },
    ]),
  ) as unknown as SpriteDef['anims'];
  return { ...def, parts: [...def.parts, ...extra.values()], anims };
}

/** The djinn's head: a topknot in a gold ring, a heavy brow, a gold earring and a forked beard. */
const HEAD = `
    .......hhh.....
    ......hhhhi....
    .......YYY.....
    .......hhi.....
    .....kkkkkkk...
    ....klllllllk..
    ...kllllllllll.
    k..kliiillliil.
    .k.klKOlllKOll.
    .kkllllllllmll.
    ..Ykmlllllllll.
    ..Y.klmllllmlk.
    .....kllmmmmk..
    ......klhhhhl..
    ........hhh....
    .........h.....
  `;

const COLOURS = {
  armour: 'turquoise',
  legs: 'turquoise',
  feet: 'turquoise',
  garb: 'gold',
  trim: 'gold',
  skin: 'turquoise',
  hair: 'night',
  heapHead: 'turquoise',
  eyes: 'gold',
  tabard: 'turquoise',
} as const;

export const djinn = genie({
  unit: 'djinn',
  build: 'sumo',
  weapon: 'hand',
  style: 'melee',
  head: HEAD,
  colours: COLOURS,
});

export const lampDjinn = genie({
  unit: 'lamp_djinn',
  build: 'sumo2',
  weapon: 'hand',
  style: 'melee',
  head: HEAD,
  colours: { ...COLOURS, garb: 'sand' },
});

export const grandDjinn = genie({
  unit: 'grand_djinn',
  build: 'sumo3',
  weapon: 'hand',
  style: 'melee',
  head: HEAD.replace('.......hhh.....\n    ......hhhhi....', '.....Y.Y.Y.....\n    .....YYYYY.....'),
  colours: { ...COLOURS, garb: 'umber', heapHead: 'gold' },
});
