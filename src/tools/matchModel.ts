/**
 * Trains the testing area's match model and fills its bank of close matches (spec 0078):
 * npm run match-model -- [--rounds 300] [--fights 40] [--bank 12] [--fresh]
 *
 * Each round builds a match (half of them the model's even match, half plain random teams, so the win
 * curve's steepness learns too), fights it, and learns from the result. Prints how far off the
 * predictions were, block by block, and writes docs/playtest/match-model.json, which the testing area
 * loads and keeps learning into. The fights the user saved there (`misses`) are always kept, also with --fresh.
 *
 * Then, for 1 to 8 a side, with items and without, it tries the model's even matches until `--bank` of them per size are proven
 * close (40 to 60% over 100 fights) on the current balance, and writes docs/playtest/even-matches.json:
 * the testing area's Random even match draws from it instantly. Matches from an older balance are dropped.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createGameCtx } from '../content';
import { createRng } from '../core/rng';
import {
  bankAdd,
  bankFor,
  CLOSE_POINTS,
  DEFAULT_MODEL,
  EMPTY_BANK,
  fingerprint,
  instantEvenMatch,
  learn,
  measure,
  parseBank,
  parseModel,
  type MatchBank,
  predict,
  type MatchModel,
  TRAINER,
  withSavedMisses,
} from '../ui/matchModel';
import { addResult, finish, newTally, randomTeam, type TestSetup } from '../ui/testing';

const args = process.argv.slice(2);
const num = (flag: string, d: number): number => {
  const i = args.indexOf(flag);
  return i >= 0 ? Number(args[i + 1]) || d : d;
};
const rounds = num('--rounds', 300);
const fights = num('--fights', 40);
const FILE = 'docs/playtest/match-model.json';
const BANK_FILE = 'docs/playtest/even-matches.json';
const perSize = num('--bank', 12);

const ctx = createGameCtx();
const rng = createRng(num('--seed', 7));
const rand = (): number => rng.next();
const onDisk = (): MatchModel =>
  existsSync(FILE) ? parseModel(JSON.parse(readFileSync(FILE, 'utf8'))) : DEFAULT_MODEL;
let model: MatchModel = args.includes('--fresh') ? DEFAULT_MODEL : onDisk();

const BLOCK = 50;
let errSum = 0;
let evenErr = 0;
let evenN = 0;
for (let r = 1; r <= rounds; r++) {
  const size = 3 + Math.floor(rand() * 5);
  const even = r % 2 === 0;
  const setup: TestSetup = even
    ? instantEvenMatch(ctx, model, size, rand).setup
    : { units: [...randomTeam(ctx, 'player', size, rand), ...randomTeam(ctx, 'enemy', size, rand)] };
  const predicted = predict(ctx, model, setup);
  const tally = newTally();
  measure(ctx, setup, fights, Math.floor(rand() * 1e9), (res) => addResult(tally, res));
  const summary = finish(tally, ctx.config.battle.ticksPerSecond);
  const measured = summary.playerWins / summary.fights;
  errSum += Math.abs(measured - predicted);
  if (even) {
    evenErr += Math.abs(measured - 0.5);
    evenN++;
  }
  model = learn(ctx, model, setup, summary, `${TRAINER} round ${r}`).model;
  if (r % BLOCK === 0 || r === rounds) {
    const n = r % BLOCK === 0 ? BLOCK : r % BLOCK;
    console.log(
      `rounds ${String(r).padStart(4)}: mean miss ${((errSum / n) * 100).toFixed(1)} pts, even matches off 50% by ${((evenErr / Math.max(1, evenN)) * 100).toFixed(1)} pts, k ${model.k}`,
    );
    errSum = 0;
    evenErr = 0;
    evenN = 0;
  }
}
// Read again now: the user may have saved fights from the game while this trained.
model = withSavedMisses(model, onDisk());
writeFileSync(FILE, `${JSON.stringify(model, null, 2)}\n`);
console.log(
  `wrote ${FILE}: ${Object.keys(model.units).length} unit and ${Object.keys(model.items).length} item factors, learned from ${model.learned} batches`,
);

// The bank: close matches proven by fighting, for each team size.
const balance = fingerprint(ctx);
let bank: MatchBank = existsSync(BANK_FILE)
  ? parseBank(JSON.parse(readFileSync(BANK_FILE, 'utf8')))
  : EMPTY_BANK;
bank = { version: 1, matches: bank.matches.filter((m) => m.balance === balance) };
const winRate = (setup: TestSetup, n: number): number => {
  const t = newTally();
  measure(ctx, setup, n, Math.floor(rand() * 1e9), (res) => addResult(t, res));
  return t.playerWins / n;
};
for (const withItems of [true, false])
  for (let size = 1; size <= 8; size++) {
    let tries = 0;
    while (bankFor(bank, size, balance, withItems).length < perSize && tries < perSize * 40) {
      tries++;
      const { setup } = instantEvenMatch(ctx, model, size, rand, withItems);
      if (Math.abs(winRate(setup, 30) - 0.5) > 0.2) continue;
      const rate = winRate(setup, 100);
      if (Math.abs(rate - 0.5) <= CLOSE_POINTS) bank = bankAdd(bank, { setup, rate, fights: 100, balance });
    }
    console.log(
      `${size} a side, ${withItems ? 'with' : 'no'} items: ${bankFor(bank, size, balance, withItems).length} close matches (${tries} tried)`,
    );
  }
writeFileSync(BANK_FILE, `${JSON.stringify(bank, null, 2)}\n`);
console.log(`wrote ${BANK_FILE}: ${bank.matches.length} matches on balance ${balance}`);
