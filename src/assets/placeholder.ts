/**
 * Pure fallback art: a deterministic shape + colour + first letter derived from a content id.
 * Used by the manifest when an asset file is missing, so new content always renders. No browser
 * or Node APIs, so it is unit-testable anywhere.
 */
import { factionColors, nodeColors, palette } from '../ui/theme';

/** Icon art only: units are drawn from their 3D models (src/render3d/unitStage.ts). */
export type AssetKind = 'item' | 'node' | 'trait';

/** Canvas size per kind, matching the generated art. */
export const assetSize: Readonly<Record<AssetKind, number>> = {
  item: 96,
  node: 64,
  trait: 48,
};

/** FNV-1a, 32-bit. Stable across runs and engines. */
export function hashId(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Theme colours only, so placeholders stay inside the palette. */
const swatches: readonly string[] = [
  ...Object.values(factionColors),
  ...Object.values(nodeColors),
  palette.mana,
  palette.heal,
];

const pick = <T>(list: readonly T[], h: number, fallback: T): T => list[h % list.length] ?? fallback;

function shapePath(shape: number, s: number): string {
  const c = s / 2;
  const r = s * 0.4;
  const f = (x: number): string => (Math.round(x * 100) / 100).toString();
  switch (shape) {
    case 0: // circle
      return `<circle cx="${f(c)}" cy="${f(c)}" r="${f(r)}"`;
    case 1: // diamond
      return `<path d="M${f(c)} ${f(c - r)}L${f(c + r)} ${f(c)}L${f(c)} ${f(c + r)}L${f(c - r)} ${f(c)}Z"`;
    case 2: {
      // hexagon
      const pts: string[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        pts.push(`${f(c + r * Math.cos(a))},${f(c + r * Math.sin(a))}`);
      }
      return `<polygon points="${pts.join(' ')}"`;
    }
    default: // rounded square
      return `<rect x="${f(c - r)}" y="${f(c - r)}" width="${f(r * 2)}" height="${f(r * 2)}" rx="${f(s * 0.08)}"`;
  }
}

/** The fallback SVG markup for an asset that has no file. Deterministic in (kind, id). */
export function placeholderSvg(kind: AssetKind, id: string): string {
  const s = assetSize[kind];
  const h = hashId(`${kind}:${id}`);
  const fill = pick(swatches, h, palette.dust);
  const shape = (h >>> 8) % 4;
  const letter = escapeXml((/[a-z0-9]/i.exec(id)?.[0] ?? '?').toUpperCase());
  const stroke = Math.max(1, Math.round(s / 32));
  const fontSize = Math.round(s * 0.42);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">` +
    `<rect width="${s}" height="${s}" rx="${Math.round(s * 0.12)}" fill="${palette.night}"/>` +
    `${shapePath(shape, s)} fill="${fill}" fill-opacity="0.85" stroke="${palette.ink}" stroke-width="${stroke}"/>` +
    `<text x="${s / 2}" y="${s / 2}" dy="0.35em" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" ` +
    `font-weight="bold" font-size="${fontSize}" fill="${palette.parchment}" stroke="${palette.ink}" ` +
    `stroke-width="${stroke}" paint-order="stroke">${letter}</text></svg>`
  );
}

/** A data: URI for any SVG markup. */
export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
