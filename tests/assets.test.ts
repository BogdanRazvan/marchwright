import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { placeholderSvg, svgDataUri } from '../src/assets/placeholder';
import { contentDb } from '../src/content';
import type { NodeType } from '../src/core/defs';

const assetsDir = fileURLToPath(new URL('../src/assets/', import.meta.url));
const has = (folder: string, id: string): boolean => existsSync(`${assetsDir}${folder}/${id}.svg`);

const nodeTypes: readonly NodeType[] = [
  'battle',
  'elite',
  'pit',
  'event',
  'rest',
  'treasure',
  'boss',
  'excursion',
];

describe('asset files', () => {
  it.each(Object.keys(contentDb.items))('item %s has art', (id) => expect(has('items', id)).toBe(true));
  it.each(Object.keys(contentDb.traits))('trait %s has art', (id) => expect(has('traits', id)).toBe(true));
  it.each(nodeTypes)('node %s has art', (type) => expect(has('nodes', type)).toBe(true));
});

describe('placeholderSvg', () => {
  it('returns a self-contained SVG for an unknown id', () => {
    const svg = placeholderSvg('item', 'not_a_real_item');
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).toContain('viewBox="0 0 96 96"');
    expect(svg).toContain('>N</text>');
    expect(svg).not.toMatch(/href|url\(/);
  });

  it('is deterministic and differs by id', () => {
    expect(placeholderSvg('item', 'x_item')).toBe(placeholderSvg('item', 'x_item'));
    expect(placeholderSvg('item', 'x_item')).not.toBe(placeholderSvg('item', 'y_item'));
  });

  it('escapes odd ids and encodes as a data URI', () => {
    const svg = placeholderSvg('node', '<&>');
    expect(svg).toContain('>?</text>');
    expect(svgDataUri(svg)).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
  });
});

describe('manifest', () => {
  it('resolves real files and falls back to placeholders', async () => {
    const { assetUrl, hasAsset } = await import('../src/assets/manifest');
    const trait = Object.keys(contentDb.traits)[0] ?? '';
    expect(hasAsset('trait', trait)).toBe(true);
    // Small files may be inlined by Vite as base64 data URIs; either way it is not the placeholder.
    expect(assetUrl('trait', trait)).not.toBe(svgDataUri(placeholderSvg('trait', trait)));
    expect(hasAsset('item', 'nobody')).toBe(false);
    expect(assetUrl('item', 'nobody')).toMatch(/^data:image\/svg\+xml/);
  });
});
