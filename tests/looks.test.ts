import { describe, expect, it } from 'vitest';
import { isMachine, look3d } from '../src/art/look3d';
import { contentDb } from '../src/content';

const units = Object.values(contentDb.units);
/** What a player can tell apart at a glance: body, gear and colours. */
const signature = (id: string): string => {
  const def = contentDb.units[id];
  if (!def) return id;
  const l = look3d(def);
  return [l.machine ?? l.body, [...l.props].sort().join('+'), l.hue, l.accentHue, l.tone, l.gild].join('|');
};

describe('3D looks', () => {
  it('no two units of the same faction and pool look alike', () => {
    const groups = new Map<string, string[]>();
    for (const u of units) {
      const k = `${u.faction}/${u.pool}`;
      groups.set(k, [...(groups.get(k) ?? []), u.id]);
    }
    for (const [group, ids] of groups) {
      const sigs = ids.map(signature);
      expect(new Set(sigs).size, group).toBe(ids.length);
    }
  });

  it('commons of the same faction use different bodies or weapons', () => {
    const seen = new Map<string, Set<string>>();
    for (const u of units.filter((x) => x.stars === 1 && x.pool === 'player' && !isMachine(look3d(x)))) {
      const l = look3d(u);
      const k = u.faction;
      const kit = `${l.body}|${l.props.slice(0, 2).join('+')}`;
      const set = seen.get(k) ?? new Set<string>();
      expect(set.has(kit), `${u.id} repeats ${kit}`).toBe(false);
      set.add(kit);
      seen.set(k, set);
    }
  });

  it('every evolution looks different from the unit it evolves from', () => {
    for (const u of units)
      for (const next of u.evolvesInto)
        expect(signature(next), `${u.id} -> ${next}`).not.toBe(signature(u.id));
  });

  it('upgrades are dressed up: a cape from rare, gilded metal from unique', () => {
    // A machine (spec 0047) wears no cape: it grows into a bigger machine instead.
    for (const u of units.filter((x) => x.pool === 'player' && !isMachine(look3d(x)))) {
      const l = look3d(u);
      if (u.stars >= 2)
        expect(
          l.props.some((p) => /Cape|Cloak/.test(p)),
          u.id,
        ).toBe(true);
      expect(l.gild, u.id).toBe(u.stars >= 3);
    }
  });
});

describe('evolution choices', () => {
  const mainWeapon = (id: string): string => {
    const def = contentDb.units[id];
    return def ? (look3d(def).props[0] ?? '') : '';
  };
  it('the two options take different paths, weapons and accent colours', () => {
    for (const u of units) {
      const [a, b] = u.evolvesInto;
      if (!a || !b) continue;
      const da = contentDb.units[a];
      const db = contentDb.units[b];
      expect(da?.passive?.id, a).toBeDefined();
      expect(da?.passive?.id, `${a} vs ${b}`).not.toBe(db?.passive?.id);
      expect(mainWeapon(a), `${a} vs ${b}`).not.toBe(mainWeapon(b));
      if (da && db) expect(look3d(da).accentHue, `${a} vs ${b}`).not.toBe(look3d(db).accentHue);
    }
  });

  it('gives blows a weight: tanks heavy, shinobi fighters and archers light, bosses heaviest', () => {
    const avg = (pred: (u: (typeof units)[number]) => boolean): number => {
      const ws = units.filter(pred).map((u) => look3d(u).feel.weight);
      return ws.reduce((a, b) => a + b, 0) / ws.length;
    };
    expect(avg((u) => u.styles[0] === 'tank')).toBeGreaterThan(avg((u) => u.styles[0] === 'dps'));
    // The Eastern Dynasty's melee shinobi (named, so retagging styles can't quietly empty the check).
    const shinobi = ['genin', 'chunin'].map((id) => contentDb.units[id]);
    for (const u of shinobi) {
      expect(u).toBeDefined();
      if (u) expect(look3d(u).feel.weight, u.id).toBeLessThan(1);
    }
    const bosses = units.filter((u) => look3d(u).boss);
    for (const u of bosses) expect(look3d(u).feel.weight).toBe(1.6);
    for (const u of units) expect(look3d(u).feel.impact, u.id).toMatch(/^#[0-9a-f]{6}$/);
  });
});
