import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { keepAchievements } from '../electron/achievements';
import { createGameCtx } from '../src/content';
import {
  achievementText,
  earned,
  newDailyRun,
  newRun,
  type FinishedDays,
  type OwnedUnit,
  type Phase,
  type RunState,
} from '../src/core';
import { setPlatform } from '../src/platform';
import { createBrowserPlatform } from '../src/platform/browser';
import { createDesktopPlatform } from '../src/platform/electron';
import { useGame } from '../src/ui/store';
import { ctx as testCtx, fakeStorage, setup } from './helpers';

/** Spec 0165 task 8 (AC-12, AC-3). */
const ctx = createGameCtx();
const { units, items, traits } = ctx.content.db;
const RUN = newRun(ctx, 7);
const MAP = { kind: 'map' } as const;
const WON: Phase = { kind: 'ended', outcome: 'victory' };
const LOST: Phase = { kind: 'ended', outcome: 'defeat' };

const ids = (before: RunState, after: RunState, daily: FinishedDays = {}): string[] =>
  earned(testCtx, before, after, daily);
const having = (more: Partial<RunState>): RunState => ({ ...RUN, phase: MAP, ...more });
/** The step that ends a run. */
const ends = (phase: Phase, more: Partial<RunState> = {}, daily: FinishedDays = {}): string[] =>
  ids(having(more), having({ ...more, phase }), daily);

const nodeOf = (type: string): string => {
  const node = Object.values(RUN.map.nodes).find((n) => n.type === type);
  if (!node) throw new Error(`no ${type}`);
  return node.id;
};

interface FightOf {
  /** Your units, by def. */
  readonly own: readonly string[];
  readonly foes?: readonly string[];
  readonly at?: string;
  readonly won?: boolean;
  readonly traveler?: string;
  readonly theirs?: boolean;
}
/** The end of a fight, from its battle phase back to the map. */
function closes(f: FightOf, more: Partial<RunState> = {}, next: Phase = MAP): string[] {
  const all = [...f.own, ...(f.traveler ? [f.traveler] : [])];
  const phase: Phase = {
    kind: 'battle',
    node: nodeOf(f.at ?? 'battle'),
    input: {
      seed: 1,
      player: all.map((def, x) => setup(def, x, 1)),
      enemy: (f.foes ?? ['t_frail']).map((def, x) => setup(def, x, 6)),
      ...(more.warlord ? { warlord: more.warlord } : {}),
    },
    won: f.won ?? true,
    attempt: 0,
    reward: { gold: 0, item: null },
    loss: null,
    ...(f.theirs ? {} : { fielded: f.own.map((_, i) => i) }),
  };
  return ids(having({ ...more, phase }), having({ ...more, phase: next }));
}

const owned = (def: string, held: readonly string[] = []): OwnedUnit => ({
  uid: 90,
  def,
  items: held,
  bonus: {},
  slot: { kind: 'bench', index: 0 },
});
const unitOf = (stars: number): string =>
  Object.values(units).find((u) => u.pool === 'player' && u.stars === stars)!.id;
const itemOf = (tier: number): string => Object.values(items).find((i) => i.tier === tier && !i.relic)!.id;
const relic = Object.values(items).find((i) => i.relic)!.id;
/** `n` different lines of a faction. */
const lines = (faction: string, n: number): string[] =>
  Object.values(units)
    .filter((u) => u.faction === faction && u.pool === 'player' && u.stars === 1)
    .slice(0, n)
    .map((u) => u.id);

describe('the list', () => {
  const list = ctx.config.achievements;

  it('has 25, each id once, and none changed or gone since Steam got them', () => {
    const kept = JSON.parse(
      readFileSync(new URL('fixtures/achievements.json', import.meta.url), 'utf8'),
    ) as string[];
    expect(list).toHaveLength(25);
    expect(new Set(list.map((a) => a.id)).size).toBe(25);
    expect(list.map((a) => a.id).sort()).toEqual([...kept].sort());
  });

  it('says its own numbers', () => {
    const texts = Object.fromEntries(list.map((a) => [a.id, achievementText(ctx, a)]));
    for (const text of Object.values(texts)) expect(text).not.toMatch(/[{}]/);
    expect(texts['HOARD']).toBe('Hold 100 gold at once.');
    expect(texts['ITEM_BUILT']).toBe('Combine two items into a Rare one.');
    expect(texts['TRIAL_10']).toContain(`trial ${ctx.config.trials.length}`);
  });
});

describe('a won run', () => {
  it('counts when it is won, and not when it is lost', () => {
    expect(ends(WON)).toContain('RUN_WON');
    expect(ends(LOST)).toEqual([]);
    expect(ids(having({ phase: WON }), having({ phase: WON }))).toEqual([]);
  });

  it('counts for its own warlord alone', () => {
    for (const { id } of ctx.config.warlords)
      expect(ends(WON, { warlord: id }).filter((a) => a.startsWith('WARLORD_'))).toEqual([
        `WARLORD_${id.toUpperCase()}`,
      ]);
    expect(ends(LOST, { warlord: 'widow' })).toEqual([]);
  });

  it('counts for its trial and those below', () => {
    const at = (trial: number): string[] => ends(WON, { trial }).filter((a) => a.startsWith('TRIAL_'));
    expect(at(0)).toEqual([]);
    expect(at(1)).toEqual(['TRIAL_1']);
    expect(at(4)).toEqual(['TRIAL_1']);
    expect(at(5)).toEqual(['TRIAL_1', 'TRIAL_5']);
    expect(at(9)).toEqual(['TRIAL_1', 'TRIAL_5']);
    expect(at(10)).toEqual(['TRIAL_1', 'TRIAL_5', 'TRIAL_10']);
  });

  it('is undefeated only without a lost battle', () => {
    expect(ends(WON)).toContain('NO_DEFEAT');
    expect(ends(WON, { stats: { ...RUN.stats, battlesLost: 1 } })).not.toContain('NO_DEFEAT');
    expect(ends(LOST)).not.toContain('NO_DEFEAT');
  });
});

describe('a beaten boss', () => {
  const boss = { own: ['t_striker'], at: 'boss' };

  it('counts for its act', () => {
    const acts = (f: FightOf, act: number): string[] =>
      closes(f, { act }).filter((a) => a.startsWith('ACT_'));
    expect(acts(boss, 0)).toEqual(['ACT_1']);
    expect(acts(boss, 1)).toEqual(['ACT_2']);
    expect(acts(boss, 2)).toEqual([]);
    expect(acts({ ...boss, won: false }, 0)).toEqual([]);
    expect(acts({ ...boss, at: 'elite' }, 0)).toEqual([]);
  });

  it('is by a thread at 10 health, and not at 11', () => {
    expect(closes(boss, { health: 10 })).toContain('LAST_LEGS');
    expect(closes(boss, { health: 11 })).not.toContain('LAST_LEGS');
    expect(closes({ ...boss, at: 'battle' }, { health: 10 })).not.toContain('LAST_LEGS');
  });

  it('is without loss when all you fielded still stand', () => {
    const NO_LOSS = 'BOSS_NO_LOSS';
    expect(closes({ ...boss, own: ['t_striker', 't_dummy'] })).toContain(NO_LOSS);
    // The frail one stands in front of a striker and falls.
    const fell = { ...boss, own: ['t_frail', 't_dummy', 't_striker'], foes: ['t_striker'] };
    expect(closes(fell)).not.toContain(NO_LOSS);
    expect(closes({ ...boss, at: 'elite' })).not.toContain(NO_LOSS);
    // A hired traveler is not one of yours, so his fall doesn't count.
    const hired = { ...boss, own: ['t_dummy', 't_striker'], traveler: 't_frail' };
    expect(closes({ ...hired, foes: ['t_archer'] })).toContain(NO_LOSS);
  });
});

describe('the warband', () => {
  it('a unit with 3 stars', () => {
    const joins = (stars: number): string[] => ids(having({}), having({ units: [owned(unitOf(stars))] }));
    expect(joins(3)).toEqual(['THREE_STARS']);
    expect(joins(2)).toEqual([]);
  });

  it('four of them standing as a fight is won', () => {
    const three = unitOf(3);
    const four = [three, three, three, three];
    expect(closes({ own: four })).toContain('FOUR_VETERANS');
    expect(closes({ own: [three, three, three, unitOf(2)] })).not.toContain('FOUR_VETERANS');
    expect(closes({ own: four, won: false })).not.toContain('FOUR_VETERANS');
    // A traveler makes no fourth.
    expect(closes({ own: four.slice(1), traveler: three })).not.toContain('FOUR_VETERANS');
  });

  it('a built item of tier 2, not one found or one of another tier', () => {
    const built = (id: string): string[] =>
      ids(having({}), having({ stats: { ...RUN.stats, itemsBuilt: [id] } }));
    expect(built(itemOf(2))).toEqual(['ITEM_BUILT']);
    expect(built(itemOf(3))).toEqual([]);
    expect(ids(having({}), having({ inventory: [itemOf(2)] }))).toEqual([]);
  });

  it('a relic, once, and not another item of its tier', () => {
    expect(ids(having({}), having({ inventory: [relic] }))).toEqual(['RELIC']);
    expect(ids(having({}), having({ inventory: [itemOf(3)] }))).toEqual([]);
    // From the bench to a unit is no new relic.
    const carried = having({ units: [owned(unitOf(1), [relic])] });
    expect(ids(having({ inventory: [relic], units: [owned(unitOf(1))] }), carried)).toEqual([]);
  });

  it('a faction at its highest level in a won fight', () => {
    const FULL = 'FULL_FACTION';
    // Templars: 2 and 4 lines.
    expect(traits['templars']?.thresholds.map((t) => t.count)).toEqual([2, 4]);
    expect(closes({ own: lines('templars', 4) })).toContain(FULL);
    expect(closes({ own: lines('templars', 3) })).not.toContain(FULL);
    expect(closes({ own: lines('templars', 4), won: false })).not.toContain(FULL);
    // The Herald counts 2 more.
    expect(closes({ own: lines('templars', 2) }, { warlord: 'herald' })).toContain(FULL);
    // A fight between other warbands, like a wager's.
    expect(closes({ own: lines('templars', 4), theirs: true })).not.toContain(FULL);
  });

  it('100 gold at once', () => {
    expect(ids(having({ gold: 99 }), having({ gold: 100 }))).toEqual(['HOARD']);
    expect(ids(having({ gold: 90 }), having({ gold: 99 }))).toEqual([]);
    expect(ids(having({ gold: 100 }), having({ gold: 120 }))).toEqual([]);
  });
});

describe('daily runs', () => {
  const DAY = '2026-12-25';
  const days = (n: number, more: FinishedDays = {}): FinishedDays => ({
    ...Object.fromEntries(Array.from({ length: n }, (_, i) => [`2026-12-0${i + 1}`, { finished: true }])),
    ...more,
  });

  it('count when finished, won or lost', () => {
    expect(ends(LOST, { daily: DAY }, days(1))).toEqual(['DAILY']);
    expect(ends(WON, { daily: DAY }, days(1))).toContain('DAILY');
    expect(ends(LOST, {}, days(1))).toEqual([]);
  });

  it('on 7 days, those given up left out', () => {
    expect(ends(LOST, { daily: DAY }, days(7))).toEqual(['DAILY', 'DAILY_WEEK']);
    expect(ends(LOST, { daily: DAY }, days(6, { '2026-12-20': {} }))).toEqual(['DAILY']);
  });
});

const g = useGame.getState;
/** A run one step from its end: a boss fight of the last act, won. */
const almostWon = (run: RunState): RunState => ({
  ...run,
  act: 2,
  phase: {
    kind: 'battle',
    node: Object.values(run.map.nodes).find((n) => n.type === 'boss')!.id,
    input: { seed: 1, player: [setup(unitOf(1), 0, 1)], enemy: [setup(unitOf(1), 0, 6)] },
    won: true,
    attempt: 0,
    reward: { gold: 0, item: null },
    loss: null,
    fielded: [0],
  },
});

describe('in the game', () => {
  const kept = new Map<string, string>();
  const list = (): string[] => JSON.parse(kept.get('marchwright:achievements') ?? '[]') as string[];
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal('localStorage', fakeStorage(kept));
    setPlatform(createBrowserPlatform());
    useGame.setState({ run: null, toast: null, dailyScores: {}, dailySave: null, practice: false });
  });

  it('a won run unlocks and says so, the second time without a word', async () => {
    for (const again of [false, true]) {
      useGame.setState({ run: almostWon(RUN), toast: null });
      expect(g().dispatch({ type: 'finishBattle' })).toBe(true);
      await Promise.resolve();
      expect(list().filter((id) => id === 'RUN_WON')).toHaveLength(1);
      if (again) expect(g().toast).toBeNull();
      else expect(g().toast).toMatch(/^Achievement: .*Warband Triumphant/);
    }
  });

  it('a practice run that wins unlocks nothing', async () => {
    g().startPractice(almostWon(RUN));
    g().dispatch({ type: 'finishBattle' });
    await Promise.resolve();
    expect(list()).toEqual([]);
    expect(g().toast ?? '').not.toContain('Achievement');
  });

  it('a daily played to its end counts, and one given up does not', () => {
    g().startDaily('2026-12-24');
    g().abandonRun();
    expect(g().dailyScores['2026-12-24']?.finished).toBeUndefined();
    expect(list()).toEqual([]);
    g().startDaily('2026-12-25');
    useGame.setState({ run: almostWon(newDailyRun(ctx, '2026-12-25')) });
    g().dispatch({ type: 'finishBattle' });
    expect(g().dailyScores['2026-12-25']?.finished).toBe(true);
    expect(list()).toContain('DAILY');
    // A later try given up doesn't take it back.
    g().startDaily('2026-12-25');
    g().abandonRun();
    expect(g().dailyScores['2026-12-25']).toMatchObject({ finished: true, tries: 2 });
  });
});

describe('on the desktop', () => {
  it('the page keeps each once, and speaks only without Steam', async () => {
    for (const steam of [false, true]) {
      const unlock = vi.fn(() => Promise.resolve());
      const trouble = vi.fn();
      const files = { 'achievements.json': '["RUN_WON"]' };
      const { achievements } = createDesktopPlatform(
        { write: () => Promise.resolve(), unlock, presence: () => Promise.resolve() },
        { files, steam },
        trouble,
      );
      expect(achievements.unlock('RUN_WON')).toBe(false);
      expect(achievements.unlock('HOARD')).toBe(!steam);
      expect(achievements.unlock('HOARD')).toBe(false);
      expect(unlock.mock.calls).toEqual([['HOARD']]);
      unlock.mockRejectedValueOnce(new Error('full'));
      achievements.unlock('RELIC');
      await vi.waitFor(() => expect(trouble).toHaveBeenCalledOnce());
    }
  });

  /** The shell's files, and what Steam hears. */
  function shell(text?: string) {
    const disk: Record<string, string> = text === undefined ? {} : { 'achievements.json': text };
    const log: string[] = [];
    const files = {
      all: () => ({ ...disk }),
      write: vi.fn((name: string, t: string | null) => {
        disk[name] = t ?? '';
        log.push('file');
        return Promise.resolve();
      }),
    };
    return { disk, log, files, steam: { unlock: (id: string) => void log.push(id) } };
  }

  it('the list is written first, then Steam is told', async () => {
    const { disk, log, files, steam } = shell();
    const kept = keepAchievements(files, steam);
    await kept.unlock('HOARD');
    await kept.unlock('HOARD');
    expect(log).toEqual(['file', 'HOARD', 'HOARD']);
    expect(disk['achievements.json']).toBe('["HOARD"]');
  });

  it('one earned with Steam closed is sent on the next start', async () => {
    const { log, files, steam } = shell('["RUN_WON"]');
    const closed = keepAchievements(files, null);
    closed.sendAll();
    await closed.unlock('HOARD');
    expect(log).toEqual(['file']);
    keepAchievements(files, steam).sendAll();
    expect(log).toEqual(['file', 'RUN_WON', 'HOARD']);
  });

  it('a full disk still tells Steam, and a broken list starts anew', async () => {
    const { log, files, steam } = shell('junk');
    files.write.mockRejectedValueOnce(new Error('full'));
    await expect(keepAchievements(files, steam).unlock('HOARD')).rejects.toThrow('full');
    expect(log).toEqual(['HOARD']);
  });
});
