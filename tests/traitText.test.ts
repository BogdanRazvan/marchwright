import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { contentDb } from '../src/content';
import { TraitTooltip, UnitTooltip } from '../src/ui/components/info';

// The 3D stage hangs itself on `window` in dev when `info.tsx` loads.
vi.hoisted(() => vi.stubGlobal('window', globalThis));

/** Faction and class texts go through `MarkedText`: a raw `[frost:frost]` must never reach the player. */
const RAW = /\[[a-z]+:[^\]]*\]/;

describe('trait text in tooltips', () => {
  it('shows keyword marks as words in every faction and class tooltip', () => {
    for (const id of Object.keys(contentDb.traits))
      expect(renderToStaticMarkup(createElement(TraitTooltip, { id })), id).not.toMatch(RAW);
  });

  it('shows them as words in every unit tooltip, its faction and class notes included', () => {
    for (const id of Object.keys(contentDb.units))
      expect(renderToStaticMarkup(createElement(UnitTooltip, { def: id })), id).not.toMatch(RAW);
  });
});
