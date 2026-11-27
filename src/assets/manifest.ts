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
