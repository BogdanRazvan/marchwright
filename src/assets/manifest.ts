/**
 * The single asset registry. Every asset lives at src/assets/<folder>/<contentId>.svg; Vite picks
 * up whatever files exist at build time, so replacing art is just dropping in a file with the same
 * name. Missing files fall back to a generated placeholder; nothing here ever throws.
 */
import { type AssetKind, placeholderSvg, svgDataUri } from './placeholder';

export type { AssetKind } from './placeholder';
export { placeholderSvg } from './placeholder';

const globs: Record<AssetKind, Record<string, string>> = {
  item: import.meta.glob('./items/*.svg', { eager: true, query: '?url', import: 'default' }),
  node: import.meta.glob('./nodes/*.svg', { eager: true, query: '?url', import: 'default' }),
  trait: import.meta.glob('./traits/*.svg', { eager: true, query: '?url', import: 'default' }),
};

/** './items/iron_shard.svg' -> 'iron_shard' */
const idFromPath = (path: string): string => path.replace(/^.*\//, '').replace(/\.svg$/, '');

const registry: Record<AssetKind, ReadonlyMap<string, string>> = {
  item: toMap(globs.item),
  node: toMap(globs.node),
  trait: toMap(globs.trait),
};

function toMap(files: Record<string, string>): ReadonlyMap<string, string> {
  return new Map(Object.entries(files).map(([path, url]) => [idFromPath(path), url]));
}

const placeholderCache = new Map<string, string>();

export function hasAsset(kind: AssetKind, id: string): boolean {
  return registry[kind].has(id);
}

/** The real asset URL, or a placeholder data: URI when no file exists. Never throws. */
export function assetUrl(kind: AssetKind, id: string): string {
  const url = registry[kind].get(id);
  if (url !== undefined) return url;
  const key = `${kind}:${id}`;
  let uri = placeholderCache.get(key);
  if (uri === undefined) {
    uri = svgDataUri(placeholderSvg(kind, id));
    placeholderCache.set(key, uri);
  }
  return uri;
}

/** The node art's raw SVG text, to cut its glyph out of the round token (spec 0061). */
const nodeRaw: Record<string, string> = import.meta.glob('./nodes/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const nodeGlyphs = new Map<string, string>();

/**
 * A map node's glyph alone, without its round token, for the wax seals of the map (spec 0061).
 * Node art is a 64 px token: a disc, a ring, a highlight, then the glyph placed in 13..51. Falls back
 * to the whole token when a file does not follow that shape.
 */
export function nodeGlyphUrl(type: string): string {
  const hit = nodeGlyphs.get(type);
  if (hit !== undefined) return hit;
  const raw = Object.entries(nodeRaw).find(([path]) => idFromPath(path) === type)?.[1];
  const m = raw?.match(/^<svg[^>]*>\s*<circle[^>]*\/>\s*<circle[^>]*\/>\s*<path[^>]*\/>([\s\S]*)<\/svg>\s*$/);
  const uri = m?.[1]
    ? svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="13 13 38 38">${m[1]}</svg>`)
    : assetUrl('node', type);
  nodeGlyphs.set(type, uri);
  return uri;
}
