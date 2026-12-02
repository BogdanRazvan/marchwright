import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isMachine, look3d, MACHINE_CLIPS, type Clips } from '../src/art/look3d';
import { contentDb } from '../src/content';

/** Animation clip names stored in a GLB's JSON chunk. */
function glbClips(body: string): Set<string> {
  const b = readFileSync(new URL(`../public/models/kaykit/${body}.glb`, import.meta.url));
  const len = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + len).toString()) as { animations?: { name: string }[] };
  return new Set((json.animations ?? []).map((a) => a.name));
}

/**
 * The battle view plays a unit's clips by name and silently skips one its model lacks, so a
 * missing name would quietly lose an attack, a reaction or a death. Every clip every unit's look
 * names must exist on its body.
 */
describe('animation clips', () => {
  it('every clip a unit look names exists on its body, reactions included', () => {
    const cache = new Map<string, Set<string>>();
    for (const def of Object.values(contentDb.units)) {
      const look = look3d(def);
      // A machine's clips are built by the forge (spec 0047), under fixed names.
      if (isMachine(look)) {
        expect(look.clips, def.id).toEqual(MACHINE_CLIPS);
        continue;
      }
      let have = cache.get(look.body);
      if (!have) {
        have = glbClips(look.body);
        cache.set(look.body, have);
      }
      for (const [key, name] of Object.entries(look.clips) as [keyof Clips, string][])
        expect(have.has(name), `${def.id} ${look.body} ${key}=${name}`).toBe(true);
    }
  });
});
