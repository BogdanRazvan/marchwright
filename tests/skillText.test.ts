import { describe, expect, it } from 'vitest';
import { contentDb } from '../src/content';
import { config } from '../src/content/config';
import { describe as render, plainSkill, unknownMarks } from '../src/core/text';

/** Skill text (spec 0051): a short headline and one short line of keyword marks, for every unit. */
const units = Object.values(contentDb.units);
const skills = units.flatMap((u) => {
  const a = contentDb.abilities[u.ability]!;
  const lv = { level: u.stars, ailments: config.ailments };
  const out = [
    {
      who: `${u.id} ${a.id}`,
      name: a.name,
      head: a.headline,
      line: render(a.description, a, 'ability', lv),
      raw: a.description,
    },
  ];
  if (u.passive)
    out.push({
      who: `${u.id} ${u.passive.id}`,
      name: u.passive.name,
      head: u.passive.headline,
      line: render(u.passive.description, u.passive, 'triggers', lv),
      raw: u.passive.description,
    });
  return out;
});

describe('skill text', () => {
  it('every ability and passive has a headline of one to four words, no numbers', () => {
    for (const s of skills) {
      expect(s.head, s.who).toBeTruthy();
      const words = (s.head ?? '').split(/\s+/).length;
      expect(words, s.who).toBeLessThanOrEqual(4);
      expect(s.head, s.who).not.toMatch(/\d/);
      // The headline says what it does; it never repeats the skill's name (shown just above it).
      const norm = (x: string): string => x.toLowerCase().replace(/[^a-z]/g, '');
      const [h, n] = [norm(s.head ?? ''), norm(s.name)];
      expect(h.includes(n) || n.includes(h), `${s.who}: "${s.head}" repeats "${s.name}"`).toBe(false);
    }
  });

  it('never says a negative number of "less"', () => {
    for (const s of skills) expect(plainSkill(s.line), s.who).not.toMatch(/-\d[\d.]*% less/);
    expect(skills.find((s) => s.who === 'barrow_wight chill_touch')?.line).toContain('20% less damage');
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
