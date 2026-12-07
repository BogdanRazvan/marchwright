/**
 * Ink marks on the board (spec 0091 D): brush strokes in black ink with one accent colour, painted on a
 * canvas together with an *order* map that says when each pixel is written (0 first, 1 last). The
 * material reveals the mark in that order, so a mark writes itself on like a brush, then fades.
 * Display only; textures are cached per mark and colour.
 */
import { CanvasTexture, NoColorSpace, ShaderMaterial, SRGBColorSpace, type Texture } from 'three';
import type { InkMark } from '../art/spellLook';

const SIZE = 256;
/** Warm black, the same family as the ink look's shadows. */
const INK = '#1d1612';
/** Paper, for the carved lines of a seal. */
const PAPER = '#f3ead2';

type P = readonly [number, number];

/** A tiny seeded random, so every mark of a kind is drawn the same. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Paints on the colour canvas and the order canvas at once. Coordinates run from -1 to 1. */
class Brush {
  constructor(
    readonly c: CanvasRenderingContext2D,
    readonly o: CanvasRenderingContext2D,
  ) {}
  private px(v: number): number {
    return SIZE / 2 + v * (SIZE / 2) * 0.94;
  }
  private orderStyle(t: number): string {
    const v = Math.round(Math.max(0, Math.min(1, t)) * 255);
    return `rgb(${v},${v},${v})`;
  }
  /** A dab of the brush: a filled circle on both canvases. */
  dab(x: number, y: number, r: number, color: string, order: number, alpha = 1): void {
    const X = this.px(x);
    const Y = this.px(y);
    const R = Math.max(0.6, r * (SIZE / 2) * 0.94);
    this.c.globalAlpha = alpha;
    this.c.fillStyle = color;
    this.c.beginPath();
    this.c.arc(X, Y, R, 0, Math.PI * 2);
    this.c.fill();
    this.c.globalAlpha = 1;
    this.o.fillStyle = this.orderStyle(order);
    this.o.beginPath();
    this.o.arc(X, Y, R, 0, Math.PI * 2);
    this.o.fill();
  }
  /**
   * A tapered stroke along a polyline: width `w` at its fullest, thinning at both ends (more at the
   * tail), written from order `o0` to `o1`.
   */
  stroke(pts: readonly P[], w: number, color: string, o0: number, o1: number, rnd = seeded(7)): void {
    const lens: number[] = [0];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1] as P;
      const b = pts[i] as P;
      lens.push((lens[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = lens[lens.length - 1] ?? 0;
    const steps = Math.max(8, Math.round(total * 90));
    let seg = 1;
    for (let k = 0; k <= steps; k++) {
      const d = (k / steps) * total;
      while (seg < pts.length - 1 && (lens[seg] ?? 0) < d) seg++;
      const a = pts[seg - 1] as P;
      const b = pts[seg] as P;
      const l0 = lens[seg - 1] ?? 0;
      const l1 = lens[seg] ?? 1;
      const f = l1 > l0 ? (d - l0) / (l1 - l0) : 0;
      const t = k / steps;
      // Pressed in at the start, lifted off at the end, a little dry brush wobble.
      const taper = Math.min(1, t * 6) * Math.pow(Math.max(0, 1 - t), 0.35);
      const r = (w / 2) * (0.35 + 0.65 * taper) * (0.9 + 0.2 * rnd());
      this.dab(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, r, color, o0 + (o1 - o0) * t);
    }
  }
}

const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 32): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });

/** Draw one mark. `accent` is the ability's colour. Exported for tests (any 2D context works). */
export function paintMark(b: Brush, mark: InkMark, accent: string): void {
  const rnd = seeded(mark.length * 131 + 17);
  switch (mark) {
    case 'dashes': {
      // A shower of slanted brush dashes: where the arrows (or bones) come down.
      const n = 18;
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2;
        const d = Math.sqrt(rnd()) * 0.78;
        const x = Math.cos(a) * d;
        const y = Math.sin(a) * d;
        const L = 0.16 + rnd() * 0.08;
        b.stroke(
          [
            [x - L * 0.5, y - L * 0.85],
            [x + L * 0.5, y + L * 0.85],
          ],
          0.06,
          i % 3 === 0 ? accent : INK,
          (i / n) * 0.85,
          (i / n) * 0.85 + 0.12,
          rnd,
        );
      }
      return;
    }
    case 'hanko': {
      // Five ink points joined in a pentagon, then the red seal stamped in the middle.
      const pts: P[] = Array.from({ length: 6 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        return [Math.cos(a) * 0.82, Math.sin(a) * 0.82] as const;
      });
      b.stroke(pts, 0.05, INK, 0, 0.55, rnd);
      for (let i = 0; i < 5; i++) {
        const p = pts[i] as P;
        b.dab(p[0], p[1], 0.07, INK, (i / 5) * 0.55);
      }
      // The stamp: a slightly rough red square with a carved star and border.
      const s = 0.34;
      for (let y = -s; y <= s; y += 0.02)
        for (let x = -s; x <= s; x += 0.02) {
          const edge = Math.max(Math.abs(x), Math.abs(y)) > s - 0.02;
          if (edge && rnd() < 0.25) continue;
          b.dab(x, y, 0.018, accent, 0.62);
        }
      const star: P[] = Array.from({ length: 6 }, (_, i) => {
        const a = -Math.PI / 2 + (((i * 2) % 5) * Math.PI * 2) / 5;
        return [Math.cos(a) * 0.22, Math.sin(a) * 0.22] as const;
      });
      b.stroke(star, 0.035, PAPER, 0.62, 0.62, rnd);
      const inset = s - 0.07;
      b.stroke(
        [
          [-inset, -inset],
          [inset, -inset],
          [inset, inset],
          [-inset, inset],
          [-inset, -inset],
        ],
        0.025,
        PAPER,
        0.62,
        0.62,
        rnd,
      );
      return;
    }
    case 'bloom': {
      // A watercolour bloom: soft pools of the colour with darker dried edges, an ink sprig on top.
      for (let i = 0; i < 6; i++) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * 0.32;
        const cx = Math.cos(a) * d;
        const cy = Math.sin(a) * d;
        const r = 0.32 + rnd() * 0.2;
        for (let k = 10; k >= 1; k--) {
          const rr = (r * k) / 10;
          // Faint in the middle, stronger at the rim, as watercolour dries.
          b.dab(cx, cy, rr, accent, Math.hypot(cx, cy) + rr * 0.9, k === 10 ? 0.22 : 0.05);
        }
      }
      b.stroke(
        [
          [-0.05, 0.35],
          [0, 0.1],
          [0.04, -0.25],
        ],
        0.035,
        INK,
        0.15,
        0.45,
        rnd,
      );
      for (const [x, y, dx] of [
        [0.0, 0.05, -1],
        [0.02, -0.1, 1],
        [0.03, -0.22, -1],
      ] as const)
        b.stroke(
          [
            [x, y],
            [x + dx * 0.14, y - 0.06],
            [x + dx * 0.2, y - 0.02],
          ],
          0.05,
          INK,
          0.35,
          0.55,
          rnd,
        );
      return;
    }
    case 'enso': {
      // One open brush circle, written round, with a thin inner arc of the colour.
      const a0 = -Math.PI * 0.6;
      b.stroke(arc(0, 0, 0.74, a0, a0 + Math.PI * 1.85, 48), 0.11, INK, 0, 0.8, rnd);
      b.stroke(arc(0, 0, 0.6, a0 + 0.4, a0 + Math.PI * 1.3, 32), 0.035, accent, 0.2, 0.8, rnd);
      return;
    }
    case 'slash': {
      // A heavy brush cut and a thin coloured one beside it.
      b.stroke(
        [
          [-0.82, 0.55],
          [-0.1, 0.05],
          [0.82, -0.5],
        ],
        0.15,
        INK,
        0,
        0.5,
        rnd,
      );
      b.stroke(
        [
          [-0.7, 0.72],
          [0.05, 0.2],
          [0.75, -0.25],
        ],
        0.05,
        accent,
        0.15,
        0.6,
        rnd,
      );
      return;
    }
    case 'splat': {
      // A splash of the colour with ink speckles flung out.
      for (let i = 0; i < 9; i++) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * 0.22;
        b.dab(Math.cos(a) * d, Math.sin(a) * d, 0.18 + rnd() * 0.12, accent, d, 0.8);
      }
      for (let i = 0; i < 16; i++) {
        const a = rnd() * Math.PI * 2;
        const d = 0.4 + rnd() * 0.5;
        b.dab(Math.cos(a) * d, Math.sin(a) * d, 0.02 + rnd() * 0.05, i % 2 ? INK : accent, d);
      }
      b.stroke(arc(0, 0, 0.36, 0, Math.PI * 1.7, 24), 0.03, INK, 0.3, 0.6, rnd);
      return;
    }
    case 'frost': {
      // A six-armed frost star over a pale wash of the colour.
      for (let k = 8; k >= 1; k--) b.dab(0, 0, 0.7 * (k / 8), accent, 0, 0.06);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const c = Math.cos(a);
        const s = Math.sin(a);
        b.stroke(
          [
            [0, 0],
            [c * 0.78, s * 0.78],
          ],
          0.06,
          INK,
          0,
          0.7,
          rnd,
        );
        for (const [d, side] of [
          [0.4, 1],
          [0.4, -1],
          [0.6, 1],
          [0.6, -1],
        ] as const) {
          const ta = a + side * 0.7;
          b.stroke(
            [
              [c * d, s * d],
              [c * d + Math.cos(ta) * 0.16, s * d + Math.sin(ta) * 0.16],
            ],
            0.035,
            INK,
            d,
            d + 0.15,
            rnd,
          );
        }
      }
      return;
    }
    case 'rune': {
      // A carved rune (Algiz) in a circle: stem, two arms, the colour under the ink.
      b.stroke(arc(0, 0, 0.78, -Math.PI / 2, Math.PI * 1.5, 48), 0.04, accent, 0.55, 0.95, rnd);
      const strokes: [P[], number, number][] = [
        [
          [
            [0, 0.6],
            [0, -0.6],
          ],
          0,
          0.3,
        ],
        [
          [
            [0, 0.05],
            [-0.38, -0.45],
          ],
          0.3,
          0.45,
        ],
        [
          [
            [0, 0.05],
            [0.38, -0.45],
          ],
          0.45,
          0.6,
        ],
      ];
      for (const [p, o0, o1] of strokes) {
        b.stroke(
          p.map(([x, y]) => [x + 0.04, y + 0.04] as const),
          0.16,
          accent,
          o0,
          o1,
          rnd,
        );
        b.stroke(p, 0.11, INK, o0, o1, rnd);
      }
      return;
    }
    case 'crack': {
      // Jagged cracks running out from the blow, a pale dust of the colour where it landed.
      for (let k = 6; k >= 1; k--) b.dab(0, 0, 0.32 * (k / 6), accent, 0, 0.12);
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
        const pts: P[] = [[0, 0]];
        let x = 0;
        let y = 0;
        let ang = a;
        const L = 0.55 + rnd() * 0.35;
        for (let j = 1; j <= 4; j++) {
          ang += (rnd() - 0.5) * 0.9;
          x += Math.cos(ang) * (L / 4);
          y += Math.sin(ang) * (L / 4);
          pts.push([x, y]);
        }
        b.stroke(pts, 0.07, INK, 0, 0.75, rnd);
      }
      return;
    }
    case 'wave': {
      // Three arcs going out (+x): a shout, a shove, a wail.
      [0.28, 0.52, 0.78].forEach((r, i) => {
        b.stroke(
          arc(-0.35, 0, r + 0.25, -0.7, 0.7, 24),
          i === 1 ? 0.09 : 0.06,
          i === 1 ? accent : INK,
          i * 0.3,
          i * 0.3 + 0.25,
          rnd,
        );
      });
      return;
    }
    case 'line': {
      // One straight thrust along +x, a coloured line beside it. Drawn for a long, narrow plane (the
      // plane is stretched along x to the shot's length and kept about half a cell wide), so the
      // strokes are wide here and come out thin on the board.
      b.stroke(
        [
          [-0.9, 0.2],
          [0.9, 0.2],
        ],
        0.16,
        accent,
        0.05,
        0.75,
        rnd,
      );
      b.stroke(
        [
          [-0.95, -0.05],
          [0.95, -0.05],
        ],
        0.2,
        INK,
        0,
        0.7,
        rnd,
      );
      b.stroke(
        [
          [0.82, 0.55],
          [0.96, -0.05],
          [0.82, -0.65],
        ],
        0.14,
        INK,
        0.7,
        0.85,
        rnd,
      );
      return;
    }
    case 'sun': {
      // A disc of the colour and brush rays around it: judgement, a blessing.
      for (let k = 6; k >= 1; k--) b.dab(0, 0, 0.24 * (k / 6), accent, 0, k === 6 ? 0.9 : 0.2);
      const n = 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r1 = i % 2 ? 0.62 : 0.82;
        b.stroke(
          [
            [Math.cos(a) * 0.34, Math.sin(a) * 0.34],
            [Math.cos(a) * r1, Math.sin(a) * r1],
          ],
          0.06,
          INK,
          0.2 + (i / n) * 0.5,
          0.3 + (i / n) * 0.5,
          rnd,
        );
      }
      return;
    }
  }
}

/** The colour and order textures of a mark in a colour. */
export function markTextures(mark: InkMark, accent: string): { map: Texture; order: Texture } {
  const make = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = SIZE;
    return [cv, cv.getContext('2d') as CanvasRenderingContext2D];
  };
  const [cc, c] = make();
  const [oc, o] = make();
  // Unwritten pixels are written last.
  o.fillStyle = '#ffffff';
  o.fillRect(0, 0, SIZE, SIZE);
  paintMark(new Brush(c, o), mark, accent);
  const map = new CanvasTexture(cc);
  map.colorSpace = SRGBColorSpace;
  const order = new CanvasTexture(oc);
  order.colorSpace = NoColorSpace;
  return { map, order };
}

export { Brush };

/** A mark's material: reveal runs 0..1 as the brush writes; opacity fades it out. */
export function markMaterial(map: Texture, order: Texture): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      map: { value: map },
      order: { value: order },
      reveal: { value: 0 },
      opacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform sampler2D order;
      uniform float reveal;
      uniform float opacity;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(map, vUv);
        float o = texture2D(order, vUv).r;
        float a = c.a * (1.0 - smoothstep(reveal - 0.05, reveal, o)) * opacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(c.rgb, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
}
