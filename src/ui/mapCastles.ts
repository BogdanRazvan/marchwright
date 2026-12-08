/**
 * The siege's castle on the act map (spec 0097): a small walled castle on a rocky crag beside every siege
 * node, so you see the siege coming before you choose a route. Pure SVG strings in the map's ink style;
 * the foot is at (x, y). Its class is `ml-castle` (the act's arena keeps `ml-arena`, spec 0093).
 */
import type { Season } from './mapScenery';

const INK = '#4a3521';
const f1 = (v: number): string => (Math.round(v * 10) / 10).toString();
const ink = (w = 0.8): string => ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;

/** A castle's mark on the map: its drawing, the room it takes around (x, y - ry) and its name. */
export interface CastleMark {
  readonly svg: string;
  readonly rx: number;
  readonly ry: number;
  readonly name: string;
}

/** The half width and half height of a castle's room on the map (the small landmark size). */
export const CASTLE_RX = 30;
export const CASTLE_RY = 27;

/** A castle on a crag with its foot at (x, y), in the season's light. */
export function castleMark(x: number, y: number, season: Season, name: string): CastleMark {
  const rock = season === 'winter' ? '#b9bcc0' : '#9a8f7c';
  const rockDark = season === 'winter' ? '#8f949a' : '#7a6f5e';
  const stone = '#c9c1ae';
  const stoneDark = '#a9a08c';
  const roof = season === 'winter' ? '#eef2f6' : '#b0392c';
  let o = `<ellipse cx="${f1(x + 4)}" cy="${f1(y + 2)}" rx="30" ry="6" fill="rgba(30,22,10,.22)"/>`;
  // The crag: a broken rock under the walls.
  o += `<path d="M${f1(x - 30)} ${f1(y)}l7 -10l5 2l6 -9h24l5 7l6 -2l7 12z" fill="${rock}"${ink(0.8)}/>`;
  o += `<path d="M${f1(x - 14)} ${f1(y)}l4 -7M${f1(x + 9)} ${f1(y)}l-3 -8M${f1(x + 20)} ${f1(y - 3)}l-4 -5" stroke="${rockDark}" stroke-width="1"/>`;
  // The curtain wall, crenellated, with its gate.
  const wy = y - 17;
  o += `<path d="M${f1(x - 20)} ${f1(y - 9)}V${f1(wy)}h40V${f1(y - 9)}z" fill="${stoneDark}"${ink(0.8)}/>`;
  for (let i = 0; i < 6; i++)
    o += `<rect x="${f1(x - 19 + i * 7)}" y="${f1(wy - 3)}" width="3.6" height="3" fill="${stoneDark}"${ink(0.5)}/>`;
  o += `<path d="M${f1(x - 3.5)} ${f1(y - 9)}v-5a3.5 3.5 0 0 1 7 0v5z" fill="#2a1f16"/>`;
  // The keep behind the wall, with a banner.
  o += `<path d="M${f1(x - 7)} ${f1(wy)}V${f1(wy - 18)}h14V${f1(wy)}z" fill="${stone}"${ink(0.8)}/>`;
  for (let i = 0; i < 3; i++)
    o += `<rect x="${f1(x - 7 + i * 5.2)}" y="${f1(wy - 21)}" width="3.6" height="3" fill="${stone}"${ink(0.5)}/>`;
  o += `<rect x="${f1(x - 1.2)}" y="${f1(wy - 13)}" width="2.4" height="4" fill="#2a1f16"/>`;
  o += `<path d="M${f1(x)} ${f1(wy - 21)}v-8" stroke="${INK}"/><path d="M${f1(x)} ${f1(wy - 29)}l7 2.2-7 2.2z" fill="#b8322a"${ink(0.4)}/>`;
  // Two round towers with pointed roofs at the wall's ends.
  for (const dx of [-21, 21]) {
    const tx = x + dx;
    o += `<path d="M${f1(tx - 5)} ${f1(y - 9)}V${f1(wy - 7)}h10V${f1(y - 9)}z" fill="${stone}"${ink(0.8)}/>`;
    o += `<path d="M${f1(tx - 6.5)} ${f1(wy - 7)}L${f1(tx)} ${f1(wy - 19)}L${f1(tx + 6.5)} ${f1(wy - 7)}z" fill="${roof}"${ink(0.8)}/>`;
    o += `<rect x="${f1(tx - 1)}" y="${f1(wy - 2)}" width="2" height="3.5" fill="#2a1f16"/>`;
  }
  // Shade on the right of the keep, the light from the left as on every landmark.
  o += `<path d="M${f1(x + 2)} ${f1(wy)}V${f1(wy - 18)}h5V${f1(wy)}z" fill="#000" opacity=".12"/>`;
  return { svg: `<g class="ml-castle">${o}</g>`, rx: CASTLE_RX, ry: CASTLE_RY, name };
}

/** The dotted footpath from a siege node's edge to its castle (`d` an SVG path), drawn as the map's footpaths. */
export function castleSpur(d: string): string {
  return `<path class="ml-castle-road" d="${d}" fill="none" stroke="#6b5233" stroke-opacity=".75" stroke-width="2.5" stroke-dasharray="0.5 7" stroke-linecap="round"/>`;
}
