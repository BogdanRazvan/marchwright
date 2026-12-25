import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyAction,
  dailyOf,
  dailyScore,
  forRun,
  loadSave,
  newDailyRun,
  serializeSave,
  type RunState,
} from '../src/core';
import { createGameCtx } from '../src/content';
import { setPlatform, type Platform } from '../src/platform';
import { botStep, playRun } from '../src/tools/bot';
import { dayName, dayOf, endTry, readScores, startTry } from '../src/ui/dailyScores';
import { useGame } from '../src/ui/store';

const ctx = createGameCtx();
const DAY = '2026-12-25';

const toFight = (s: RunState): RunState => {
  for (let i = 0; i < 80 && s.phase.kind !== 'battle'; i++) s = botStep(forRun(ctx, s), s, { picks: [] });
  if (s.phase.kind !== 'battle') throw new Error('no battle');
  return s;
};

describe('the daily run (spec 0164)', () => {
  it('is the same for everyone on a day, and another the next', () => {
    expect(newDailyRun(ctx, DAY)).toEqual(newDailyRun(createGameCtx(), DAY));
    expect(dailyOf(ctx, '2026-12-26').seed).not.toBe(dailyOf(ctx, DAY).seed);
    const days = Array.from({ length: 28 }, (_, i) =>
      dailyOf(ctx, `2027-02-${String(i + 1).padStart(2, '0')}`),
    );
    expect(new Set(days.map((d) => d.seed)).size).toBe(28);
    expect(new Set(days.map((d) => d.warlord)).size).toBeGreaterThan(4);
  });

  it('plays out the same twice, stays a daily to the end, and scores', () => {
    const play = (): RunState => playRun(ctx, newDailyRun(ctx, DAY)).final;
    const end = play();
    expect(play()).toEqual(end);
    expect(end.daily).toBe(DAY);
    const { total, floor, lines } = dailyScore(ctx, end);
    expect(floor).toBeGreaterThan(0);
    expect(total).toBe(lines.reduce((n, l) => n + l.points, 0));
  });

  it('health and the win count only once the run is won', () => {
    const s = newDailyRun(ctx, DAY);
    const per = ctx.config.daily.score;
    // Every run stands on floor 1 from the start.
    expect(dailyScore(ctx, s).total).toBe(per.floor);
    const won = { ...s, health: 40, phase: { kind: 'ended', outcome: 'victory' } } as RunState;
    expect(dailyScore(ctx, won).total).toBe(per.floor + per.victory + 40 * per.health);
  });

  it('saves and loads; a broken day is dropped', () => {
    const s = newDailyRun(ctx, DAY);
    const r = loadSave(ctx, serializeSave(s, 1));
    expect(r.ok && r.run).toEqual(s);
    expect(loadSave(ctx, serializeSave({ ...s, daily: 'x' }, 1)).ok).toBe(false);
  });
});

describe('daily scores', () => {
  it('keep the best try and count them all, for 30 days', () => {
    let s = endTry(startTry({}, DAY), DAY, 120);
    s = endTry(startTry(s, DAY), DAY, 90);
    expect(s[DAY]).toEqual({ best: 120, tries: 2 });
    expect(readScores(JSON.stringify(s))).toEqual(s);
    expect(readScores('junk')).toEqual({});
    expect(readScores('{"x":{"tries":1},"2026-01-01":null}')).toEqual({});
    for (let d = 1; d <= 31; d++) s = startTry(s, `2027-01-${String(d).padStart(2, '0')}`);
    expect(Object.keys(s)).toHaveLength(30);
    expect(s[DAY]).toBeUndefined();
  });

  it('a day is the date on the player’s own clock', () => {
    expect(dayOf(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
    expect(dayName('2026-01-05')).toBe('5 Jan');
  });
});

describe('the daily run in the store', () => {
  const slots = new Map<string, string>();
  beforeEach(() => {
    slots.clear();
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
      removeItem: (k: string) => void kept.delete(k),
    });
    setPlatform({
      now: () => 1,
      saves: {
        load: (k: string) => Promise.resolve(slots.get(k) ?? null),
        save: (k: string, v: string) => Promise.resolve(void slots.set(k, v)),
        remove: (k: string) => Promise.resolve(void slots.delete(k)),
      },
    } as unknown as Platform);
    useGame.setState({ run: null, dailyScores: {}, dailySave: null, hasSave: false });
  });

  it('leaves your own run saved, and both can be continued', async () => {
    const g = useGame.getState;
    g().startNew(5, 0);
    g().pickWarlord('widow');
    g().startDaily(DAY);
    expect(g().run?.daily).toBe(DAY);
    g().toTitle();
    await g().init();
    expect(g()).toMatchObject({ hasSave: true, dailySave: DAY });
    await g().continueRun();
    expect(g().run).toMatchObject({ seed: 5, warlord: 'widow' });
    await g().continueDaily();
    expect(g().run?.daily).toBe(DAY);
    await g().abandonRun();
    await g().init();
    expect(g()).toMatchObject({ hasSave: true, dailySave: null });
    expect(g().dailyScores[DAY]).toEqual({ best: ctx.config.daily.score.floor, tries: 1 });
  });

  it('fights keep the run’s own dice', () => {
    const g = useGame.getState;
    g().startDaily(DAY);
    // The last state before the fight, found with the bot.
    let s = g().run!;
    for (let i = 0; i < 80; i++) {
      const next = botStep(g().ctx, s, { picks: [] });
      if (next.phase.kind === 'battle') break;
      s = next;
    }
    const fought = toFight(s);
    const seed = (fought.phase as { input: { seed: number } }).input.seed;
    // The warband the bot fielded, back before the fight.
    s = { ...fought, phase: s.phase };
    const plain = applyAction(ctx, s, { type: 'startBattle' });
    expect(plain.ok && plain.state.phase.kind === 'battle' && plain.state.phase.input.seed).toBe(seed);
    useGame.setState({ run: s });
    expect(g().dispatch({ type: 'startBattle' })).toBe(true);
    expect(g().run?.phase).toMatchObject({ input: { seed } });
  });

  it('a finished daily scores and clears its save', async () => {
    const g = useGame.getState;
    g().startDaily(DAY);
    let s = g().run!;
    let last = s;
    for (let i = 0; i < 4000 && s.phase.kind !== 'ended'; i++) {
      last = s;
      s = botStep(g().ctx, s, { picks: [] });
    }
    useGame.setState({ run: last });
    g().dispatch({ type: 'finishBattle' });
    expect(g().run?.phase.kind).toBe('ended');
    const { total } = dailyScore(ctx, g().run!);
    expect(g()).toMatchObject({ dailyBest: true, dailySave: null });
    expect(g().dailyScores[DAY]).toEqual({ best: total, tries: 1 });
    await g().init();
    expect(g().dailySave).toBeNull();
    expect(g().dailyScores[DAY]?.best).toBe(total);
  });
});
