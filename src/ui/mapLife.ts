/**
 * The act map's moving life (spec 0088): herds that graze and amble, carts on the roads, rabbits, deer, a
 * fox and ducks, and clouds of many sizes that cast a shadow and sometimes rain. Pure: numbers in, SVG
 * markup out. Every piece moves by CSS (`src/ui/scenery.css`), so reduced motion holds it still.
 */
import { beast, cloudPuff, INK } from './mapLandmarks';
import type { Pt } from './mapRoads';
import type { Season } from './mapScenery';

const f1 = (v: number): string => (Math.round(v * 10) / 10).toString();
const ink = (w = 0.6): string => ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
const foot = (rx: number): string =>
  `<ellipse cx="0" cy="1.8" rx="${f1(rx)}" ry="1.3" fill="rgba(30,22,10,.2)"/>`;

/**
 * Something that ambles: it walks `dx` px one way (the way it faces), stops, turns, walks back and stops
 * again, over `dur` seconds; `delay` puts each one at a different point of its round.
 */
export function wander(
  x: number,
  y: number,
  dx: number,
  dur: number,
  delay: number,
  body: string,
  gait = 'walk',
): string {
  return `<g transform="translate(${f1(x)} ${f1(y)})"><g class="ml-wander ml-gait-${gait}" style="--dx:${f1(dx)}px;animation-duration:${f1(dur)}s;animation-delay:-${f1(delay)}s"><g class="ml-face" style="animation-duration:${f1(dur)}s;animation-delay:-${f1(delay)}s">${body}</g></g></g>`;
}

/** A grazing beast of a herd: it lowers its head now and then while it ambles. */
export function grazer(kind: 'cow' | 'sheep', brown: boolean, left: boolean): string {
  return `<g class="ml-graze" style="--g:${left ? -7 : 7}deg">${beast(0, 0, kind, brown, left)}</g>`;
}

/** A rabbit, side on, facing right: brown in the warm months, white in winter. */
export function rabbit(winter: boolean): string {
  const c = winter ? '#fbfbf7' : '#9a7a58';
  return `${foot(3)}<ellipse cx="0" cy="-1.4" rx="2.8" ry="2" fill="${c}"${ink(0.45)}/><circle cx="2.4" cy="-3" r="1.4" fill="${c}"${ink(0.45)}/><path d="M2 -4.2l-.6 -3M2.9 -4.2l.4 -3" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/><circle cx="-2.8" cy="-1.6" r=".8" fill="#fff"/>`;
}

/** A deer, side on, facing right. */
export function deer(winter: boolean): string {
  const c = winter ? '#8a6a4a' : '#a5703e';
  return `${foot(6)}<path d="M-4 -1v4M-2.6 -1v4M3 -1v4M4.2 -1v4" stroke="#3a2818" stroke-width=".9"/><ellipse cx="0" cy="-2.4" rx="5.4" ry="2.4" fill="${c}"${ink(0.5)}/><path d="M4 -3.4l2.4 -4.4l1.8 .2l-.6 3" fill="${c}"${ink(0.5)}/><ellipse cx="7.6" cy="-7.4" rx="1.8" ry="1.1" fill="${c}"${ink(0.45)}/><path d="M6.8 -8.4l-1 -3l-1.2 -.6M6.8 -10l.8 -1.2M7.6 -8.4l.8 -3l1.2 -.8" fill="none" stroke="#4a3521" stroke-width=".7" stroke-linecap="round"/><circle cx="-5" cy="-2.8" r="1" fill="#f6efe2"/>`;
}

/** A fox, side on, facing right, its brush out behind. */
export function fox(): string {
  return `${foot(6)}<path d="M-3.4 -1v3.6M-2 -1v3.6M2.4 -1v3.6M3.6 -1v3.6" stroke="#2a1f12" stroke-width=".9"/><path d="M-4 -2.2Q-8 -3.6 -10 -1.2Q-7.6 -.4 -4 -1" fill="#d0662a"${ink(0.45)}/><path d="M-9.6 -1.6l-.6 .5l1 .1z" fill="#fff"/><ellipse cx="0" cy="-2.2" rx="4.4" ry="1.9" fill="#d0662a"${ink(0.5)}/><path d="M3.6 -3.4l3.8 .9l-3.2 1.6z" fill="#d0662a"${ink(0.45)}/><path d="M3.8 -3.4l.3 -2l1.2 1.6" fill="#d0662a"${ink(0.4)}/><path d="M5.6 -2l1.8 .3l-1.6 .8z" fill="#fff"/>`;
}

/** A duck, side on, facing right, sitting on the water. */
export function duck(): string {
  return `<ellipse cx="0" cy="1" rx="4.4" ry="1.2" fill="rgba(255,255,255,.35)"/><path d="M-3.6 0Q-3.6 -2.6 0 -2.4Q2.6 -2.4 3 0Z" fill="#8a6a46"${ink(0.45)}/><circle cx="2.8" cy="-3.2" r="1.4" fill="#2f6a3e"${ink(0.4)}/><path d="M4 -3.2l1.6 .4l-1.6 .5z" fill="#e0a83a"/>`;
}

/** A two-wheeled cart drawn by a horse or an ox, side on, facing right; its load suits the season. */
export function cart(load: string, ox: boolean): string {
  const beastC = ox ? '#8a6a4a' : '#6a4a30';
  const animal = `<g class="ml-trot"><path d="M5 -1v3.4M6.6 -1v3.4M10.4 -1v3.4M12 -1v3.4" stroke="#2a1f12" stroke-width=".9"/><rect x="4" y="-4.6" width="9" height="4" rx="1.8" fill="${beastC}"${ink(0.5)}/><path d="M12 -4l2.2 -2.6l2 .6l-.4 2.4l-2 .2z" fill="${beastC}"${ink(0.45)}/>${ox ? '<path d="M14.4 -6.6l-.8 -1.4M15.6 -6.4l.9 -1.3" stroke="#e8dcc0" stroke-width=".7"/>' : '<path d="M12.6 -4.4l1.4 -2.6" stroke="#2a1f12" stroke-width=".9"/>'}</g>`;
  return `<ellipse cx="2" cy="2.2" rx="12" ry="1.6" fill="rgba(30,22,10,.22)"/><path d="M-2 -2.6H5" stroke="#5a3d1e" stroke-width=".9"/>${animal}<path d="M-11 -2.8h10l-.8 -1.4h-8.4z" fill="${load}"${ink(0.45)}/><rect x="-11.4" y="-3.2" width="10.8" height="3.4" rx=".5" fill="#a57a48"${ink(0.5)}/><g class="ml-wheel-spin"><circle cx="-6" cy="0.4" r="2.4" fill="#d8bd86"${ink(0.6)}/><path d="M-8.4 .4h4.8M-6 -2v4.8" stroke="${INK}" stroke-width=".5"/></g>`;
}

/** The cart's load in each season. */
export const CART_LOAD: Record<Season, string> = {
  spring: '#e6c8d6',
  summer: '#e0c060',
  autumn: '#d07a2c',
  winter: '#7a5a3a',
};

/** A point on a road's curve (the same curve as `roadPath`), t from 0 to 1. */
function onCurve(a: Pt, b: Pt, t: number): Pt {
  const dx = (b.x - a.x) * 0.5;
  const u = 1 - t;
  const x = u * u * u * a.x + 3 * u * u * t * (a.x + dx) + 3 * u * t * t * (b.x - dx) + t * t * t * b.x;
  const y = u * u * u * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t * t * t * b.y;
  return { x, y };
}

/** The length of a road's curve. */
export function roadLength(a: Pt, b: Pt): number {
  let len = 0;
  let p = a;
  for (let i = 1; i <= 24; i++) {
    const q = onCurve(a, b, i / 24);
    len += Math.hypot(q.x - p.x, q.y - p.y);
    p = q;
  }
  return len;
}

/**
 * A cart going along a road and back, staying `keep` px clear of the places at its ends: it walks there,
 * waits, turns and walks back.
 */
export function cartOnRoad(
  path: string,
  len: number,
  keep: number,
  dur: number,
  delay: number,
  body: string,
): string {
  const a = Math.min(45, (keep / len) * 100);
  const b = 100 - a;
  const t = `animation-duration:${f1(dur)}s;animation-delay:-${f1(delay)}s`;
  return `<g class="ml-cart" style="offset-path:path('${path}');--a:${f1(a)}%;--b:${f1(b)}%;offset-distance:${f1(a)}%;${t}"><g class="ml-face" style="${t}">${body}</g></g>`;
}

/**
 * A cloud and its shadow on the land below, drifting together. Its size varies; a rain cloud is darker and
 * trails rain (snow in winter) down to where its shadow falls.
 */
export function cloudWithShadow(
  y: number,
  size: number,
  rain: boolean,
  winter: boolean,
  dur: number,
  delay: number,
  r: () => number,
): string {
  const drop = 70 + size * 1.6;
  const shift = drop * 0.45;
  const k = 1 + Math.floor(r() * 1e6);
  const puff = cloudPuff(size, rng2(k), rain ? (winter ? 'snow' : 'rain') : 'fair');
  // The shadow: the cloud's own outline, dark and soft, down and to the right of it (the sun is up-left).
  const shadow = `<g class="ml-cloud-shadow" transform="translate(${f1(shift)} ${f1(drop)}) scale(1.05 .6)" filter="url(#ml-soft)" opacity="${rain ? 0.32 : 0.2}">${cloudPuff(size, rng2(k), 'shade')}</g>`;
  let fall = '';
  if (rain) {
    const n = Math.round(size / 3.2);
    for (let i = 0; i < n; i++) {
      const x0 = (i / Math.max(1, n - 1) - 0.5) * size * 2;
      const y0 = size * 0.1;
      fall += `<path class="ml-rain${winter ? ' snow' : ''}" style="animation-delay:-${f1(r() * 1.2)}s" d="M${f1(x0)} ${f1(y0)}l${f1(shift * 0.7)} ${f1(drop * 0.9)}"/>`;
    }
  }
  return `<g class="ml-cloud" style="--cy:${f1(y)}px;animation-duration:${f1(dur)}s;animation-delay:-${f1(delay)}s"><g transform="translate(0 ${f1(y)})">${shadow}<g opacity="${rain ? 0.85 : 0.75}">${fall}</g><g opacity="${rain ? 0.8 : 0.72}">${puff}</g></g></g>`;
}

/** A small seeded draw: a cloud and its shadow take the same one, so the shadow has the cloud's outline. */
function rng2(seed: number): () => number {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** The soft blur the cloud shadows use, once per layer. */
export const LIFE_DEFS = `<defs><filter id="ml-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter></defs>`;
