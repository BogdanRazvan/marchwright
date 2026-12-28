import { describe, expect, it } from 'vitest';
import { contentDb } from '../src/content';
import { config } from '../src/content/config';
import type { Effect } from '../src/core/effects/types';
import { atLevel } from '../src/core/scalar';
import { describe as render, parseMarks, plainSkill, unknownMarks } from '../src/core/text';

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

/** Every damaging ailment inside a text's data (steps, runes, buffs): "40 frost/s" at the unit's stars, all stacks. */
const perSecIn = (v: unknown, level: number): string[] => {
  if (typeof v !== 'object' || v === null) return [];
  const own: string[] = [];
  if ('type' in v && v.type === 'ailment') {
    const e = v as Extract<Effect, { type: 'ailment' }>;
    const stacks = atLevel(e.stacks ?? 1, level);
    const total = atLevel(e.dps?.flat ?? e.dps?.pct?.value ?? 0, level) * stacks;
    const word = e.element === 'fire' ? 'burn' : e.element;
    // Poison's damage is fixed: a text says how many stacks.
    if (e.element === 'poison') own.push(`[poison:${stacks} poison stack${stacks === 1 ? '' : 's'}]`);
    if (total > 0) own.push(`[${word}:${total}${e.dps?.pct ? '%' : ''} ${word}/s]`);
  }
  return [...own, ...Object.values(v).flatMap((x) => perSecIn(x, level))];
};

/** Any other way to say an ailment's damage. Healing over time ("20 health/s") is not one. */
const OTHER_WORDING =
  /damage\/s|(damage|bleeds?|burns?|poison|frost|\d%?\]?) (a|per) second|\b(burns|bleeds|stacks?) of|\bbleeds? for|\d%?\/s/;

describe('ailment damage', () => {
  it('reads the same on every skill and passive: "40 frost/s", marked, with all its stacks', () => {
    for (const u of units) {
      const a = contentDb.abilities[u.ability]!;
      for (const s of [a, ...(u.passive ? [u.passive] : [])]) {
        const { line } = skills.find((k) => k.who === `${u.id} ${s.id}`)!;
        for (const text of perSecIn(s, u.stars)) expect(line, `${u.id} ${s.id}`).toContain(text);
      }
    }
  });

  it('has no second wording on any skill, faction or item', () => {
    const lv = { level: 1, ailments: config.ailments };
    const lines = [
      ...skills,
      ...Object.entries(contentDb.traits).flatMap(([who, t]) =>
        t.thresholds.map((th) => ({ who, line: render(th.description, th, 'triggers', lv) })),
      ),
      ...Object.entries(contentDb.items).map(([who, i]) => ({
        who,
        line: render(i.description, i, 'triggers', lv),
      })),
    ];
    for (const s of lines) expect(s.line, s.who).not.toMatch(OTHER_WORDING);
  });

  it('says what a share is of', () => {
    for (const s of skills)
      if (/\d% (burn|frost|poison|bleed)\/s/.test(s.line))
        expect(s.line, s.who).toContain('of attack damage');
  });
});

describe('skill text', () => {
  it('never says a negative number of "less"', () => {
    for (const s of skills) expect(plainSkill(s.line), s.who).not.toMatch(/-\d[\d.]*% less/);
    expect(skills.find((s) => s.who === 'barrow_wight chill_touch')?.line).toContain('30% less damage');
  });

  it('gives the full damage against a target that stands alone, not a percentage on top', () => {
    for (const [who, base, low] of [
      ['shade', 200, 400],
      ['banshee', 320, 640],
      ['keening_queen', 700, 1400],
    ] as const)
      expect(plainSkill(skills.find((s) => s.who.startsWith(`${who} soul_rend`))!.line)).toMatch(
        new RegExp(`^Strikes (her target )?for ${base} magic damage, or ${low} `),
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

  it('matches the numbers a passive takes from its unit stats', () => {
    const pierce = contentDb.units.crossbowmen!;
    expect(pierce.passive?.description).toContain(
      `${(pierce.stats.armorPen ?? 0) * 100}% of the target's armor`,
    );
    const duel = contentDb.units.knight_brother!;
    const less = Math.round((1 - (duel.stats.damageTakenFromOthers ?? 1)) * 100);
    expect(duel.passive?.description).toContain(`${less}% less damage`);
  });

  it('every line is short, fully resolved, with known keyword kinds', () => {
    for (const s of skills) {
      expect(s.line, s.who).not.toMatch(/[{}]/);
      expect(unknownMarks(s.raw), s.who).toEqual([]);
      expect(plainSkill(s.line).length, `${s.who}: ${plainSkill(s.line)}`).toBeLessThanOrEqual(150);
    }
  });

  it('marks every time, so it shows bold with the timer icon', () => {
    const lv = { level: 1, ailments: config.ailments };
    const lines = [
      ...skills,
      ...units.flatMap((u) =>
        (u.bossSkills ?? []).map((k) => ({
          who: `${u.id} ${k.id}`,
          line: render(k.description, k, 'ability', { ...lv, level: u.stars }),
        })),
      ),
      ...Object.entries(contentDb.traits).flatMap(([who, t]) =>
        t.thresholds.map((th) => ({ who, line: render(th.description, th, 'triggers', lv) })),
      ),
      ...Object.entries(contentDb.items).map(([who, i]) => ({
        who,
        line: render(i.description, i, 'triggers', lv),
      })),
      ...Object.entries(contentDb.abilities).map(([who, a]) => ({
        who,
        line: render(a.description, a, 'ability', lv),
      })),
    ];
    for (const s of lines) {
      const plain = parseMarks(s.line)
        .filter((p) => !p.kind)
        .map((p) => p.text)
        .join('|');
      expect(plain, s.who).not.toMatch(/\d ?(s|sec|seconds?)\b/);
    }
  });

  it('says in parentheses how many summons can be alive at once', () => {
    for (const u of units) {
      const a = contentDb.abilities[u.ability]!;
      const caps = [...JSON.stringify(a).matchAll(/"type":"summon"[^{}]*?"max":(\d+)/g)].map((m) =>
        Number(m[1]),
      );
      const grave = [
        [u.passive?.graveRobber?.maxMinions, u.passive],
        [u.passive?.graveMark?.maxRisen, u.passive],
      ] as const;
      const want = caps.length > 0 ? [[caps[0], a] as const] : [];
      for (const [max, skill] of [...want, ...grave.filter(([n]) => n !== undefined)]) {
        const line = skills.find((s) => s.who === `${u.id} ${skill!.id}`)!.line;
        const words = caps.length > 1 ? 'of each' : max === 1 ? 'summon' : 'summons';
        expect(line, `${u.id} ${skill!.id}`).toContain(`(max ${max as number} ${words} at once)`);
      }
    }
  });
});
