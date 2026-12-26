import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SMALLEST_TEXT } from '../src/ui/fit';

/** Spec 0165 task 12 (AC-7): a Steam Deck shows the stage at two thirds, so 14px there is just over 9 pixels. */
const files = [
  ...readdirSync('src/ui', { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.css'))
    .map((f) => join('src/ui', f)),
  // The fight keeps its own style sheet.
  'src/render3d/BattleView3D.ts',
];

/** Sizes under the limit: in px, or smaller than their parent with no floor in px. */
function tooSmall(css: string): string[] {
  return [...css.matchAll(/\bfont(?:-size)?:([^;}]*)/g)].flatMap(([rule, value]) => {
    const sizes = [...value!.matchAll(/(?<![\w./])(\d*\.?\d+)(px|r?em|%)/g)];
    const px = sizes.filter((s) => s[2] === 'px').map((s) => Number(s[1]));
    if (px.length > 0) return Math.max(...px) < SMALLEST_TEXT ? [rule] : [];
    return sizes.some((s) => Number(s[1]) < (s[2] === '%' ? 100 : 1)) ? [rule] : [];
  });
}

describe('small text', () => {
  it('is never under 14px on the stage', () => {
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) expect(tooSmall(readFileSync(file, 'utf8')), file).toEqual([]);
  });

  it('would be found', () => {
    expect(tooSmall('a{font-size:13px} b{font:700 9px/14px serif} c{font-size: 0.9em}')).toHaveLength(3);
    expect(tooSmall('a{font-size:14px} b{font: inherit} c{font-size: max(14px, 0.9em)}')).toEqual([]);
  });
});
