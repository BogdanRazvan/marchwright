import { describe, expect, it } from 'vitest';
import { applyAction, createRng, newRun, type RunState } from '../src/core';
import { finishedLines, openLines, rollInn, rollUnitOffer } from '../src/core/run/offers';
import { eventChoices, pickBlocked } from '../src/core/run/places';
import { prizeUnits } from '../src/core/run/prize';
import type { Draft } from '../src/core/run/draft';
import { createGameCtx } from '../src/content';
import { botStep } from '../src/tools/bot';

/** A line owned at 3★ is finished: nothing offers it any more. */
const ctx = createGameCtx();
const db = ctx.content.db;
const start = newRun(ctx, 3);

/** The 3★ unit a line's 1★ unit ends in. */
const top = (id: string): string => {
  const next = db.units[id]!.evolvesInto[0];
  return next === undefined ? id : top(next);
};
const own = (s: RunState, defs: string[]): RunState => ({
  ...s,
  units: defs.map((def, i) => ({
    uid: 900 + i,
    def,
    items: [],
    bonus: {},
    slot: { kind: 'bench', index: i },
  })),
});
const lines = start.pool.lines;
const line = lines[0]!;

describe('finished lines', () => {
  it('leave the offers at 3★, not before, and come back when sold', () => {
    expect(openLines(ctx, own(start, [line, db.units[line]!.evolvesInto[0]!]))).toEqual(lines);
    const s = own(start, [top(line)]);
    expect([...finishedLines(ctx, s)]).toEqual([line]);
    expect(openLines(ctx, s)).toEqual(lines.filter((id) => id !== line));
    expect(openLines(ctx, own(start, []))).toEqual(lines);
  });

  it('count a unit away on a quest', () => {
    const s = own(start, [top(line)]);
    const away = { unit: s.units[0]!, quest: 'q', camp: null, from: '1:0', due: null };
    expect(openLines(ctx, { ...s, units: [], away })).not.toContain(line);
  });

  it('never leave nothing to offer', () => {
    expect(openLines(ctx, own(start, lines.map(top)))).toEqual(lines);
  });

  it('stay out of recruit rows, inns and prizes', () => {
    const done = lines.filter((_, i) => i % 3 === 0);
    const s = own(start, done.map(top));
    const open = openLines(ctx, s);
    for (let seed = 1; seed <= 100; seed++) {
      const floor = 1 + (seed % 45);
      const inn = rollInn(ctx, floor, createRng(seed), open).flatMap((o) =>
        o.kind === 'unit' ? [o.id] : [],
      );
      const row = rollUnitOffer(ctx, floor, 5, createRng(seed), open);
      expect(row).toHaveLength(5);
      const prize = prizeUnits(ctx, s as unknown as Draft, floor);
      expect(prize.length).toBeGreaterThan(0);
      for (const id of [...inn, ...row, ...prize]) expect(done).not.toContain(id);
    }
  });

  it('leave a reroll', () => {
    let s: RunState = { ...own(start, lines.slice(0, 6).map(top)), gold: 100 };
    expect(s.phase.kind).toBe('prepare');
    for (let i = 0; i < 30; i++) {
      const r = applyAction(ctx, s, { type: 'recruitReroll' });
      if (!r.ok) throw new Error(r.error);
      s = r.state;
      for (const o of s.recruitRow!.offers) expect(lines.slice(0, 6)).not.toContain(o.id);
    }
  });

  it('give up their card in a locked row', () => {
    const log = { picks: [] as string[] };
    let s = start;
    let checked = 0;
    for (let i = 0; i < 600 && s.phase.kind !== 'ended' && checked < 3; i++) {
      const row = s.recruitRow;
      const before = s;
      if (s.phase.kind === 'map' && row) {
        const offers = row.offers.map((o) => ({ ...o, sold: false }));
        const id = offers[0]!.id;
        s = {
          ...s,
          recruitRow: { offers, locked: true },
          units: [...s.units.filter((u) => u.slot.kind === 'board'), ...own(s, [top(id)]).units],
        };
        const next = botStep(ctx, s, log);
        if (next.phase.kind === 'prepare' && next.recruitRow) {
          const ids = next.recruitRow.offers.map((o) => o.id);
          expect(ids).not.toContain(id);
          expect(ids.slice(1)).toEqual(offers.slice(1).map((o) => o.id));
          expect(new Set(ids).size).toBe(ids.length);
          checked++;
        }
      }
      s = botStep(ctx, before, log);
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('are no choice of an event, and its cards do not move once one is chosen', () => {
    const event = Object.values(db.events).find((e) =>
      e.choices.some((c) => c.outcomes.some((o) => o.kind === 'recruit')),
    )!;
    const s = { ...start, pool: { ...start.pool, lines: [...lines, 'ballista'] } };
    const ph = { event: event.id, node: '1:0' };
    const all = eventChoices(ctx, s, ph).length;
    expect(eventChoices(ctx, s, { ...ph, finished: ['ballista'] })).toHaveLength(all - 1);
    expect(eventChoices(ctx, { ...s, units: own(s, [top('ballista')]).units }, ph)).toHaveLength(all);
  });

  it('can not be copied by an event', () => {
    const s = own(start, [top(line), line, lines[1]!]);
    const copy = Object.values(db.events)
      .flatMap((e) => e.choices)
      .filter((c) => JSON.stringify(c.outcomes).includes('copyPicked'));
    expect(copy).toHaveLength(2);
    for (const c of copy) {
      expect(pickBlocked(ctx, s, c, 900)).toMatch(/3★/);
      expect(pickBlocked(ctx, s, c, 901)).toMatch(/3★/);
      expect(pickBlocked(ctx, s, c, 902)).toBeNull();
    }
  });
});
