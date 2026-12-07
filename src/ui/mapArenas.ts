/**
 * The act's battle arena drawn on its map (spec 0092): the elites and the boss fight in it, so the place
 * stands on the land beside the boss, a temple court with its torii gates, a keep, a cathedral, an
 * ember pit, a glade or a frost hall. Pure SVG strings in the map's ink style; the foot is at (x, y).
 */
import type { Season } from './mapScenery';

const INK = '#4a3521';
const f1 = (v: number): string => (Math.round(v * 10) / 10).toString();
const ink = (w = 0.8): string => ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
const shadow = (x: number, y: number, rx: number): string =>
  `<ellipse cx="${f1(x + 4)}" cy="${f1(y + 2)}" rx="${f1(rx)}" ry="${f1(rx * 0.22)}" fill="rgba(30,22,10,.22)"/>`;

/** An arena's mark on the map: its drawing, the room it takes around (x, y - ry) and its name. */
export interface ArenaMark {
  readonly svg: string;
  readonly rx: number;
  readonly ry: number;
  readonly name: string;
}

const torii = (x: number, y: number, s: number): string =>
  `<path d="M${f1(x - 7 * s)} ${f1(y)}V${f1(y - 15 * s)}M${f1(x + 7 * s)} ${f1(y)}V${f1(y - 15 * s)}" stroke="#b8261e" stroke-width="${f1(2.2 * s)}"/>` +
  `<path d="M${f1(x - 10 * s)} ${f1(y - 16 * s)}q${f1(10 * s)} ${f1(2 * s)} ${f1(20 * s)} 0" fill="none" stroke="#2a1a12" stroke-width="${f1(2.4 * s)}" stroke-linecap="round"/>` +
  `<path d="M${f1(x - 8 * s)} ${f1(y - 12 * s)}h${f1(16 * s)}" stroke="#b8261e" stroke-width="${f1(1.6 * s)}"/>`;

const blossom = (x: number, y: number, s: number): string =>
  `<path d="M${f1(x)} ${f1(y)}v${f1(-9 * s)}" stroke="#4a3020" stroke-width="${f1(1.6 * s)}"/>` +
  `<circle cx="${f1(x - 3 * s)}" cy="${f1(y - 12 * s)}" r="${f1(5 * s)}" fill="#f2b8c4"${ink(0.6)}/>` +
  `<circle cx="${f1(x + 3 * s)}" cy="${f1(y - 13 * s)}" r="${f1(5.5 * s)}" fill="#f6c8d2"${ink(0.6)}/>` +
  `<circle cx="${f1(x)}" cy="${f1(y - 17 * s)}" r="${f1(4.5 * s)}" fill="#fad6de"${ink(0.6)}/>`;

function templeCourt(x: number, y: number): string {
  // A stone court, a shrine hall with a curved dark roof, torii gates either side, cherry trees.
  let o = shadow(x, y, 34);
  o += `<path d="M${f1(x - 30)} ${f1(y)}l6 -8h48l6 8z" fill="#d8ccb2"${ink(0.7)}/>`;
  o += blossom(x - 30, y - 8, 1) + blossom(x + 31, y - 7, 0.95);
  o += `<rect x="${f1(x - 11)}" y="${f1(y - 22)}" width="22" height="14" fill="#a8322a"${ink(0.8)}/>`;
  o += `<path d="M${f1(x - 3)} ${f1(y - 8)}v-8h6v8z" fill="${INK}"/>`;
  o += `<path d="M${f1(x - 18)} ${f1(y - 21)}q4 -2 8 -8h20q4 6 8 8z" fill="#2e2420"${ink(0.8)}/>`;
  o += `<path d="M${f1(x - 9)} ${f1(y - 29)}q9 -6 18 0" fill="#3a2e28"${ink(0.6)}/>`;
  o += torii(x - 22, y + 3, 0.9) + torii(x + 22, y + 4, 0.9);
  return `<g class="ml-arena">${o}</g>`;
}

function keep(x: number, y: number, season: Season): string {
  // A squat stone keep: crenellated walls, a dark arched gate, torches either side.
  const stone = '#a39c8c';
  let o = shadow(x, y, 32);
  o += `<path d="M${f1(x - 28)} ${f1(y)}V${f1(y - 14)}h56V${f1(y)}z" fill="#958e7f"${ink(0.8)}/>`;
  for (let i = 0; i < 7; i++)
    o += `<rect x="${f1(x - 28 + i * 8)}" y="${f1(y - 17)}" width="4" height="3" fill="#958e7f"${ink(0.5)}/>`;
  o += `<path d="M${f1(x - 12)} ${f1(y)}V${f1(y - 34)}h24V${f1(y)}z" fill="${stone}"${ink(0.9)}/>`;
  for (let i = 0; i < 4; i++)
    o += `<rect x="${f1(x - 12 + i * 6.6)}" y="${f1(y - 38)}" width="4" height="4" fill="${stone}"${ink(0.5)}/>`;
  o += `<path d="M${f1(x + 3)} ${f1(y)}V${f1(y - 34)}h9V${f1(y)}z" fill="#000" opacity=".13"/>`;
  o += `<path d="M${f1(x - 5)} ${f1(y)}v-9a5 5 0 0 1 10 0v9z" fill="#2a1f16"/>`;
  o += `<rect x="${f1(x - 2)}" y="${f1(y - 27)}" width="4" height="6" fill="#2a1f16"/>`;
  for (const dx of [-9, 9])
    o += `<circle cx="${f1(x + dx)}" cy="${f1(y - 9)}" r="3" fill="#ffb347" opacity=".35"/><circle cx="${f1(x + dx)}" cy="${f1(y - 9)}" r="1.2" fill="#ffcf6a"/>`;
  if (season === 'winter')
    o += `<path d="M${f1(x - 13)} ${f1(y - 38)}h26" stroke="#f4f7fb" stroke-width="2"/>`;
  o += `<path d="M${f1(x)} ${f1(y - 38)}v-9" stroke="${INK}"/><path d="M${f1(x)} ${f1(y - 47)}l8 2.5-8 2.5z" fill="#b8322a"${ink(0.4)}/>`;
  return `<g class="ml-arena">${o}</g>`;
}

function cathedral(x: number, y: number, season: Season): string {
  // A great church: a long nave, two west towers with spires, a rose window.
  const st = '#c4bcac';
  const roof = season === 'winter' ? '#eef2f6' : '#5d6a7a';
  let o = shadow(x, y, 34);
  o += `<path d="M${f1(x - 6)} ${f1(y)}V${f1(y - 18)}h32V${f1(y)}z" fill="#b0a898"${ink(0.8)}/>`;
  o += `<path d="M${f1(x - 8)} ${f1(y - 18)}L${f1(x + 10)} ${f1(y - 28)}L${f1(x + 28)} ${f1(y - 18)}z" fill="${roof}"${ink(0.8)}/>`;
  for (const dx of [-24, -10]) {
    o += `<path d="M${f1(x + dx)} ${f1(y)}V${f1(y - 30)}h11V${f1(y)}z" fill="${st}"${ink(0.8)}/>`;
    o += `<path d="M${f1(x + dx - 1)} ${f1(y - 30)}L${f1(x + dx + 5.5)} ${f1(y - 50)}L${f1(x + dx + 12)} ${f1(y - 30)}z" fill="${roof}"${ink(0.8)}/>`;
    o += `<path d="M${f1(x + dx + 5.5)} ${f1(y - 50)}v-4M${f1(x + dx + 3.5)} ${f1(y - 52)}h4" stroke="${INK}" stroke-width=".8"/>`;
  }
  o += `<path d="M${f1(x - 12)} ${f1(y)}v-8a4 4 0 0 1 8 0v8z" fill="${INK}"/>`;
  o += `<circle cx="${f1(x - 8)}" cy="${f1(y - 17)}" r="3.4" fill="#d8b04a"${ink(0.6)}/><path d="M${f1(x - 11.4)} ${f1(y - 17)}h6.8M${f1(x - 8)} ${f1(y - 20.4)}v6.8" stroke="${INK}" stroke-width=".5"/>`;
  for (let i = 0; i < 3; i++)
    o += `<path d="M${f1(x + 2 + i * 8)} ${f1(y - 4)}v-7a2 2 0 0 1 4 0v7z" fill="#5a6a8a"${ink(0.4)}/>`;
  return `<g class="ml-arena">${o}</g>`;
}

function emberPit(x: number, y: number): string {
  // A black crater of jagged rock with glowing lava in it and smoke rising.
  let o = shadow(x, y, 32);
  o += `<path d="M${f1(x - 30)} ${f1(y)}l5 -10 7 3 5 -9 6 5 7 -8 7 7 6 -4 5 8 6 -2 2 10z" fill="#3a302c"${ink(0.8)}/>`;
  o += `<ellipse cx="${f1(x + 1)}" cy="${f1(y - 6)}" rx="18" ry="5" fill="#ff7a1f"${ink(0.6)}/>`;
  o += `<ellipse cx="${f1(x + 1)}" cy="${f1(y - 6)}" rx="10" ry="2.6" fill="#ffd36a"/>`;
  o += `<ellipse cx="${f1(x + 1)}" cy="${f1(y - 6)}" rx="24" ry="9" fill="#ff8a2a" opacity=".18"/>`;
  for (const [dx, k] of [
    [-6, 0],
    [5, 1],
    [12, 2],
  ] as const)
    o += `<circle cx="${f1(x + dx)}" cy="${f1(y - 16 - k * 7)}" r="${f1(4 + k)}" fill="#8a7f78" opacity="${f1(0.5 - k * 0.12)}"/>`;
  return `<g class="ml-arena">${o}</g>`;
}

function glade(x: number, y: number, season: Season): string {
  // A clearing ringed by big old trees, a ring of stones in the middle.
  const leaf = season === 'autumn' ? '#c2702a' : season === 'winter' ? '#e8eef2' : '#3f6f34';
  const leafLt = season === 'autumn' ? '#de9a40' : season === 'winter' ? '#ffffff' : '#5a8f45';
  let o = shadow(x, y, 34);
  o += `<ellipse cx="${f1(x)}" cy="${f1(y - 6)}" rx="22" ry="7" fill="#c9c08a"${ink(0.5)}/>`;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    o += `<rect x="${f1(x + Math.cos(a) * 10 - 1.2)}" y="${f1(y - 6 + Math.sin(a) * 3.2 - 4)}" width="2.4" height="4" fill="#9a9484"${ink(0.4)}/>`;
  }
  for (const [dx, dy, s] of [
    [-27, -6, 1.1],
    [-14, -12, 0.9],
    [16, -12, 1],
    [28, -4, 1.15],
  ] as const) {
    const tx = x + dx;
    const ty = y + dy;
    o += `<path d="M${f1(tx)} ${f1(ty)}v${f1(-8 * s)}" stroke="#4a3020" stroke-width="${f1(2 * s)}"/>`;
    o += `<circle cx="${f1(tx)}" cy="${f1(ty - 15 * s)}" r="${f1(9 * s)}" fill="${leaf}"${ink(0.7)}/>`;
    o += `<circle cx="${f1(tx - 3 * s)}" cy="${f1(ty - 18 * s)}" r="${f1(4 * s)}" fill="${leafLt}"/>`;
  }
  return `<g class="ml-arena">${o}</g>`;
}

function frostHall(x: number, y: number): string {
  // A hall of pale blue ice: pillars, a steep frosted roof, icicles.
  let o = shadow(x, y, 32);
  o += `<path d="M${f1(x - 22)} ${f1(y)}V${f1(y - 18)}h44V${f1(y)}z" fill="#cfe4ee"${ink(0.8)}/>`;
  for (let i = 0; i < 5; i++)
    o += `<path d="M${f1(x - 18 + i * 9)} ${f1(y)}v-16" stroke="#8fb4c8" stroke-width="2.4"/>`;
  o += `<path d="M${f1(x - 26)} ${f1(y - 18)}L${f1(x)} ${f1(y - 42)}L${f1(x + 26)} ${f1(y - 18)}z" fill="#e8f4fa"${ink(0.9)}/>`;
  o += `<path d="M${f1(x)} ${f1(y - 42)}L${f1(x + 26)} ${f1(y - 18)}H${f1(x + 8)}z" fill="#5f8fb0" opacity=".25"/>`;
  for (let i = 0; i < 8; i++)
    o += `<path d="M${f1(x - 22 + i * 6)} ${f1(y - 18)}l1.4 ${f1(3 + (i % 3) * 1.6)}l1.4 ${f1(-3 - (i % 3) * 1.6)}" fill="#ffffff"${ink(0.4)}/>`;
  o += `<path d="M${f1(x - 4)} ${f1(y)}v-8a4 4 0 0 1 8 0v8z" fill="#2a3a48"/>`;
  return `<g class="ml-arena">${o}</g>`;
}

const DRAW: Record<string, { name: string; draw: (x: number, y: number, season: Season) => string }> = {
  temple_court: { name: 'Temple Court', draw: templeCourt },
  dungeon: { name: 'The Keep', draw: keep },
  cathedral: { name: 'The Cathedral', draw: cathedral },
  ember_pit: { name: 'The Ember Pit', draw: emberPit },
  forest_glade: { name: 'The Old Glade', draw: glade },
  frost_hall: { name: 'Frost Hall', draw: frostHall },
};

/** The map mark of an arena, or null for one with no drawing (the land arenas). */
export function arenaMark(theme: string, x: number, y: number, season: Season): ArenaMark | null {
  const d = DRAW[theme];
  if (!d) return null;
  // Drawn at 1.5 times the small landmarks' scale: it is where the act's hardest fights happen.
  const svg = `<g transform="translate(${f1(x)} ${f1(y)}) scale(${ARENA_SCALE}) translate(${f1(-x)} ${f1(-y)})">${d.draw(x, y, season)}</g>`;
  return { svg, rx: 30 * ARENA_SCALE, ry: 24 * ARENA_SCALE, name: d.name };
}

const ARENA_SCALE = 1.5;

/** The arenas the map can draw. */
export const MAP_ARENAS = Object.keys(DRAW);
