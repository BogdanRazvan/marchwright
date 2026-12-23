import { describe, expect, it } from 'vitest';
import { contentDb } from '../src/content';
import { config } from '../src/content/config';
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

describe('skill text', () => {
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
