import { describe, expect, it } from 'vitest';
import { contentDb } from '../src/content';
import { config } from '../src/content/config';
import type { Effect } from '../src/core/effects/types';
import { atLevel } from '../src/core/scalar';
import { describe as render, plainSkill, unknownMarks } from '../src/core/text';

/** Skill text (spec 0051): one short line of keyword marks, for every unit. */
const units = Object.values(contentDb.units);
const skills = units.flatMap((u) => {
  const a = contentDb.abilities[u.ability]!;
  const lv = { level: u.stars, ailments: config.ailments };
  const out = [
    {
      who: `${u.id} ${a.id}`,
      line: render(a.description, a, 'ability', lv),
      raw: a.description,
    },
  ];
  if (u.passive)
    out.push({
      who: `${u.id} ${u.passive.id}`,
      line: render(u.passive.description, u.passive, 'triggers', lv),
      raw: u.passive.description,
    });
  return out;
});

/** Every damaging ailment inside a skill (steps, runes, bombs, summons' bursts): its numbers at the unit's stars. */
const ailmentsIn = (v: unknown, level: number): { element: string; per: number; total: number }[] => {
  if (typeof v !== 'object' || v === null) return [];
  const own: { element: string; per: number; total: number }[] = [];
  if ('type' in v && v.type === 'ailment') {
    const e = v as Extract<Effect, { type: 'ailment' }>;
    const per = atLevel(e.dps.flat ?? e.dps.pct?.value ?? 0, level);
    if (per > 0) own.push({ element: e.element, per, total: per * atLevel(e.stacks ?? 1, level) });
  }
  return [...own, ...Object.values(v).flatMap((x) => ailmentsIn(x, level))];
};

describe('skill text', () => {
  it('says the damage of every burn, frost, poison and bleed, not only its stacks', () => {
    for (const u of units) {
      const a = contentDb.abilities[u.ability]!;
      for (const s of [a, ...(u.passive ? [u.passive] : [])]) {
        const line = plainSkill(skills.find((k) => k.who === `${u.id} ${s.id}`)!.line);
        const numbers = (line.match(/\d+(\.\d+)?/g) ?? []).map(Number);
        for (const x of ailmentsIn(s, u.stars))
          expect(
            numbers.includes(x.per) || numbers.includes(x.total),
            `${u.id} ${s.id}: ${x.element} of ${x.per} a stack, ${x.total} in all, is missing from "${line}"`,
          ).toBe(true);
      }
    }
  });

  it('never says a negative number of "less"', () => {
    for (const s of skills) expect(plainSkill(s.line), s.who).not.toMatch(/-\d[\d.]*% less/);
    expect(skills.find((s) => s.who === 'barrow_wight chill_touch')?.line).toContain('30% less damage');
  });

  it('gives the full damage against a target under half health, not a percentage on top', () => {
    for (const [who, base, low] of [
      ['shade', 200, 400],
      ['banshee', 320, 640],
      ['keening_queen', 700, 1400],
    ] as const)
      expect(plainSkill(skills.find((s) => s.who.startsWith(`${who} soul_rend`))!.line)).toBe(
        `Strikes her target for ${base} magic damage, or ${low} magic damage if it is under half health.`,
      );
  });

  it('gives the full share of attack damage under half health on the Stalker line', () => {
    const shots = skills.filter((s) => s.who.includes(' mercy_shot'));
    expect(shots).toHaveLength(3);
    for (const s of shots)
      expect(plainSkill(s.line), s.who).toContain(
        'for 150% of attack damage, or 300% if it is under half health.',
      );
  });

  it('keeps the frost mark for frost, not for any weaker stat', () => {
    for (const s of skills) expect(s.raw, s.who).not.toMatch(/\[frost:[^\]]*\.stats\./);
  });

  it('every line is short, fully resolved, with known keyword kinds', () => {
    for (const s of skills) {
      expect(s.line, s.who).not.toMatch(/[{}]/);
      expect(unknownMarks(s.raw), s.who).toEqual([]);
      expect(plainSkill(s.line).length, `${s.who}: ${plainSkill(s.line)}`).toBeLessThanOrEqual(150);
    }
  });
});
