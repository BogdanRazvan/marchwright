import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { simulate } from '../src/core';
import {
  bankAdd,
  bankDrop,
  bankFor,
  DEFAULT_MODEL,
  EMPTY_BANK,
  evenMatch,
  fightStatsMarkdown,
  fingerprint,
  hasItems,
  learn,
  measuredEvenMatch,
  parseBank,
  parseModel,
  predict,
  TRAINER,
  withSavedMisses,
} from '../src/ui/matchModel';
import {
  EMPTY_SETUP,
  mirror,
  place,
  randomTeam,
  teamOf,
  toBattleInput,
  type TestSetup,
} from '../src/ui/testing';
import type { BatchSummary } from '../src/ui/testing';

const ctx = createGameCtx();
const ones = Object.values(ctx.content.db.units).filter((u) => u.pool === 'player' && u.stars === 1);
const twos = Object.values(ctx.content.db.units).filter((u) => u.pool === 'player' && u.stars === 2);
const seq = (start: number) => {
  let k = start;
  return (): number => (k = (k * 9301 + 49297) % 233280) / 233280;
};

const summary = (wins: number, fights: number, setup: TestSetup): BatchSummary => ({
  fights,
  playerWins: wins,
  seconds: 10,
  units: (['player', 'enemy'] as const).flatMap((team) =>
    teamOf(setup, team).map((u, i) => ({
      team,
      setup: i,
      def: u.def,
      dealt: team === 'player' ? 900 : 300,
      taken: 400,
      healed: 0,
      survived: 0.5,
    })),
  ),
});

describe('match model (spec 0078)', () => {
  it('calls a mirror match even and a 2★ team stronger than a 1★ one', () => {
    const team = randomTeam(ctx, 'player', 4, seq(3));
    expect(predict(ctx, DEFAULT_MODEL, mirror({ units: team }, 'player'))).toBeCloseTo(0.5, 5);
    const lopsided = place(place(EMPTY_SETUP, twos[0]!.id, 3, 4), ones[0]!.id, 3, 3);
    expect(predict(ctx, DEFAULT_MODEL, lopsided)).toBeGreaterThan(0.5);
  });

  it('learns toward the side that beat its prediction and logs the miss with a reason', () => {
    const setup = mirror({ units: randomTeam(ctx, 'player', 3, seq(5)) }, 'player');
    const out = learn(ctx, DEFAULT_MODEL, setup, summary(90, 100, setup), 'test');
    expect(out.miss).toBe(true);
    expect(out.reason).toMatch(/Predicted you win 50%, measured 90%/);
    expect(out.model.learned).toBe(1);
    expect(out.model.misses).toHaveLength(1);
    // The same line-up on both sides: one learned factor per unit kind, so the mirror stays even;
    // a lopsided result on a mirror is noise the model can't pin on a unit.
    expect(predict(ctx, out.model, setup)).toBeCloseTo(0.5, 5);
  });

  // Slow when the full suite runs in parallel (three acts since spec 0118).
  it('draws an instant even match from the bank first, else from the model', { timeout: 20_000 }, () => {
    const balance = fingerprint(ctx);
    const setup = mirror({ units: randomTeam(ctx, 'player', 2, seq(9)) }, 'player');
    const bank = bankAdd(EMPTY_BANK, { setup, rate: 0.52, fights: 100, balance });
    expect(bankFor(bank, 2, balance)).toHaveLength(1);
    expect(bankFor(bank, 2, 'older')).toHaveLength(0);
    const fromBank = evenMatch(ctx, DEFAULT_MODEL, bank, 2, seq(1));
    expect(fromBank.from).toBe('bank');
    expect(fromBank.predicted).toBe(0.52);
    const fromModel = evenMatch(ctx, DEFAULT_MODEL, bankDrop(bank, setup), 2, seq(1));
    expect(fromModel.from).toBe('measured');
    expect(teamOf(fromModel.setup, 'enemy')).toHaveLength(2);
  });

  it('reads saved files back and ignores broken ones', () => {
    expect(parseModel(null)).toBe(DEFAULT_MODEL);
    expect(parseModel(JSON.parse(JSON.stringify(DEFAULT_MODEL)))).toEqual(DEFAULT_MODEL);
    expect(parseBank({ version: 1, matches: [{ nope: 1 }] }).matches).toHaveLength(0);
  });

  it('writes a fight stats entry with both line-ups and the per unit table', () => {
    const setup = mirror({ units: randomTeam(ctx, 'player', 2, seq(4)) }, 'player');
    const md = fightStatsMarkdown(
      ctx,
      '2026-12-07 10:00',
      setup,
      summary(60, 100, setup),
      5,
      0.5,
      'model',
      'x',
    );
    expect(md).toMatch(/you win 60% over 100 fights/);
    expect(md).toMatch(/\*\*Yours:\*\*/);
    expect(md.split('\n').filter((l) => l.startsWith('| P') || l.startsWith('| E'))).toHaveLength(4);
  });

  it('builds item-less matches when items are off, from the item-less bank or the model', () => {
    expect(randomTeam(ctx, 'player', 6, seq(2), false).every((u) => u.items.length === 0)).toBe(true);
    const balance = fingerprint(ctx);
    const bare = mirror({ units: randomTeam(ctx, 'player', 3, seq(8), false) }, 'player');
    const armed = mirror({ units: randomTeam(ctx, 'player', 3, seq(11), true) }, 'player');
    expect(hasItems(armed)).toBe(true);
    let bank = bankAdd(EMPTY_BANK, { setup: bare, rate: 0.5, fights: 100, balance });
    bank = bankAdd(bank, { setup: armed, rate: 0.5, fights: 100, balance });
    expect(bankFor(bank, 3, balance, false)).toHaveLength(1);
    expect(bankFor(bank, 3, balance, true)).toHaveLength(1);
    expect(evenMatch(ctx, DEFAULT_MODEL, bank, 3, seq(1), false).setup).toBe(bare);
    const guess = evenMatch(ctx, DEFAULT_MODEL, EMPTY_BANK, 4, seq(1), false);
    expect(guess.from).toBe('measured');
    expect(hasItems(guess.setup)).toBe(false);
    // Measuring the guess runs fights, like the test below.
  }, 30_000);

  it('measures a close match with the same items on both sides, close on seeds it never saw', () => {
    const { setup, predicted } = measuredEvenMatch(ctx, DEFAULT_MODEL, 4, seq(5), true);
    const items = (team: 'player' | 'enemy') =>
      teamOf(setup, team)
        .flatMap((u) => u.items)
        .sort();
    expect(items('player').length).toBeGreaterThan(0);
    expect(items('enemy')).toEqual(items('player'));
    expect(Math.abs(predicted - 0.5)).toBeLessThanOrEqual(0.2);
    let wins = 0;
    for (let i = 0; i < 100; i++)
      if (simulate(toBattleInput(setup, 50_000 + i), ctx).winner === 'player') wins++;
    expect(Math.abs(wins / 100 - 0.5)).toBeLessThanOrEqual(0.25);
  }, 30_000);
});

describe('the trainer', () => {
  it('keeps every fight the user saved, and none of its own, however many rounds it misses', () => {
    const miss = (at: string) => ({
      at,
      predicted: 0.9,
      measured: 0.1,
      fights: 40,
      reason: '',
      player: [],
      enemy: [],
    });
    const mine = Array.from({ length: 30 }, (_, i) => miss(`2026-12-22 fight ${i}`));
    const saved = { ...DEFAULT_MODEL, misses: [miss(`${TRAINER} round 1`), ...mine] };
    // 60 misses of its own have pushed all of the user's out of the list.
    const trained = {
      ...DEFAULT_MODEL,
      learned: 300,
      misses: Array.from({ length: 60 }, (_, i) => miss(`${TRAINER} round ${i}`)),
    };
    const out = withSavedMisses(trained, saved);
    expect(out.misses).toEqual(mine);
    expect(out.learned).toBe(300);
  });
});
