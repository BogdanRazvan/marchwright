import { beforeEach, describe, expect, it } from 'vitest';
import { newRun } from '../src/core/run/run';
import type { RunState } from '../src/core/run/types';
import { botStep, type BotLog } from '../src/tools/bot';
import { createGameCtx } from '../src/content';
import { listRuns, recordStep, startRecord } from '../src/ui/history';

/** Spec 0043: a played run lands in the history, every fight with its full input. */
const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
});

describe('run history', () => {
  it('records each fight and how the run ended', () => {
    const ctx = createGameCtx();
    let s: RunState = newRun(ctx, 7);
    startRecord(s, 1000);
    const log: BotLog = { picks: [] };
    for (let i = 0; i < 3000 && s.phase.kind !== 'ended'; i++) {
      const next = botStep(ctx, s, log);
      recordStep(ctx, s, next, 2000 + i);
      s = next;
    }
    const [run] = listRuns();
    expect(run?.seed).toBe(7);
    expect(run?.outcome).toBe(s.phase.kind === 'ended' ? s.phase.outcome : null);
    expect(run?.battles.length).toBeGreaterThan(3);
    for (const b of run?.battles ?? []) {
      expect(b.input.player.length).toBeGreaterThan(0);
      expect(b.warband.length).toBeGreaterThan(0);
    }
    expect(run?.finalWarband?.length).toBeGreaterThan(0);
  });
});

describe('run history events', () => {
  it('records an event choice', () => {
    const ctx = createGameCtx();
    let s: RunState = newRun(ctx, 9);
    startRecord(s, 1);
    const node = Object.values(s.map.nodes).find((n) => n.type === 'event')!;
    s = { ...s, phase: { kind: 'event', node: node.id, event: 'wayside_shrine', chosen: null } };
    const next = {
      ...s,
      phase: { kind: 'event' as const, node: node.id, event: 'wayside_shrine', chosen: 0 },
    };
    recordStep(ctx, s, next, 2);
    const ev = listRuns()[0]?.events?.[0];
    expect(ev?.title).toBe(ctx.content.db.events.wayside_shrine?.title);
    expect(ev?.choice).toBe(ctx.content.db.events.wayside_shrine?.choices[0]?.label);
  });
});
