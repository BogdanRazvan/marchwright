import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { FACTION_KIT, SIGNATURE_PARTS } from '../src/art/sprites/kit/factions';

/** Every faction wears one silhouette piece no other faction wears (spec 0130). */
const drawn = Object.values(SPRITE_DEFS).filter((d) => d.kit !== undefined);

describe('faction silhouettes', () => {
  it('every faction has one signature, and no two factions share it', () => {
    const labels = Object.values(FACTION_KIT).map((k) => k.signature);
    expect(new Set(labels).size, labels.join(', ')).toBe(labels.length);
    for (const [faction, kit] of Object.entries(FACTION_KIT)) {
      expect(kit.signature.length, faction).toBeGreaterThan(3);
      expect(
        SIGNATURE_PARTS[kit.body ?? kit.head ?? kit.headBack ?? kit.back ?? kit.legs ?? kit.base ?? ''],
        faction,
      ).toBeDefined();
    }
  });

  it('every drawn unit reports its faction and its signature', () => {
    for (const def of drawn) {
      const kit = def.kit;
      if (!kit) continue;
      expect(kit.faction, def.unit).not.toBeNull();
      const look = kit.faction ? FACTION_KIT[kit.faction] : undefined;
      expect(look, def.unit).toBeDefined();
      expect(kit.silhouette, def.unit).toBe(look?.signature);
    }
  });

  it('every drawn unit shows its signature part in its idle frames', () => {
    for (const def of drawn) {
      const kit = def.kit;
      const look = kit?.faction ? FACTION_KIT[kit.faction] : undefined;
      if (!kit || !look) continue;
      const ids = new Set(
        [look.body, look.head, look.headBack, look.back, look.legs, look.base].filter(
          (id): id is string => id !== undefined,
        ),
      );
      const shown = def.anims.idle.frames.some((f) => f.parts.some((p) => ids.has(p.part)));
      expect(shown, def.unit).toBe(true);
    }
    // Draws every sprite for the first time: slow on a busy machine.
  }, 180_000);

  it('no drawn unit wears another faction’s signature part', () => {
    for (const def of drawn) {
      const kit = def.kit;
      const look = kit?.faction ? FACTION_KIT[kit.faction] : undefined;
      if (!kit || !look) continue;
      const own = new Set(
        [look.body, look.head, look.headBack, look.back, look.legs, look.base].filter(
          (id): id is string => id !== undefined,
        ),
      );
      const borrowed = new Set<string>();
      def.anims.idle.frames.forEach((f) =>
        f.parts.forEach((p) => {
          if (SIGNATURE_PARTS[p.part] !== undefined && !own.has(p.part)) borrowed.add(p.part);
        }),
      );
      expect([...borrowed], def.unit).toEqual([]);
    }
  });
});
