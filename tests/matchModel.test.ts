import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import {
  bankAdd,
  bankDrop,
  bankFor,
  DEFAULT_MODEL,
  EMPTY_BANK,
  evenMatch,
  fightStatsMarkdown,
  fingerprint,
  learn,
  parseBank,
  parseModel,
  predict,
} from '../src/ui/matchModel';
import { EMPTY_SETUP, mirror, place, randomTeam, teamOf, type TestSetup } from '../src/ui/testing';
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

  it('draws an instant even match from the bank first, else from the model', () => {
    const balance = fingerprint(ctx);
    const setup = mirror({ units: randomTeam(ctx, 'player', 2, seq(9)) }, 'player');
    const bank = bankAdd(EMPTY_BANK, { setup, rate: 0.52, fights: 100, balance });
    expect(bankFor(bank, 2, balance)).toHaveLength(1);
    expect(bankFor(bank, 2, 'older')).toHaveLength(0);
    const fromBank = evenMatch(ctx, DEFAULT_MODEL, bank, 2, seq(1));
    expect(fromBank.from).toBe('bank');
    expect(fromBank.predicted).toBe(0.52);
    const fromModel = evenMatch(ctx, DEFAULT_MODEL, bankDrop(bank, setup), 2, seq(1));
    expect(fromModel.from).toBe('model');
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
});
