import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('core purity', () => {
  const core = files(join(__dirname, '..', 'src', 'core'));

  it('imports nothing outside src/core', () => {
    for (const f of core) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/from\s+'([^']+)'/g)) {
        const spec = m[1] as string;
        expect(spec.startsWith('.'), `${f} imports ${spec}`).toBe(true);
        expect(
          /\/(ui|render|platform|content|tools)\//.test(spec) || spec.includes('../../'),
          `${f} imports ${spec}`,
        ).toBe(false);
      }
    }
  });

  it('never uses Math.random, the clock or browser globals', () => {
    for (const f of core) {
      const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      expect(src, f).not.toMatch(
        /Math\.random|Date\.now|new Date|performance\.|window\.|document\.|localStorage/,
      );
    }
  });
});
