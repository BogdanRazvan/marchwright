/**
 * Example saves of this version for the tests (spec 0165): run it for each release, and commit what it writes.
 *
 *   npm run save-example
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { newDailyRun, newRun, RUN_STATE_VERSION, serializeSave, type RunState } from '../core';
import { createGameCtx } from '../content';
import { botStep } from './bot';

const DIR = 'tests/fixtures/saves';
const ctx = createGameCtx();

/** The bot plays until `there`. */
function play(start: RunState, there: (s: RunState) => boolean): RunState {
  let s = start;
  while (!there(s)) {
    if (s.phase.kind === 'ended') throw new Error('the run ended first');
    s = botStep(ctx, s, { picks: [] });
  }
  return s;
}

const deep = (s: RunState): boolean => s.path.length >= 8;
const examples: Readonly<Record<string, RunState>> = {
  map: play(newRun(ctx, 2024, 0, 0, 'drillmaster'), (s) => deep(s) && s.phase.kind === 'map'),
  battle: play(newRun(ctx, 2024, 0, 0, 'widow'), (s) => deep(s) && s.phase.kind === 'battle'),
  daily: play(newDailyRun(ctx, '2026-12-25'), (s) => s.path.length >= 3 && s.phase.kind === 'map'),
};
mkdirSync(DIR, { recursive: true });
for (const [name, run] of Object.entries(examples)) {
  const file = `${DIR}/v${RUN_STATE_VERSION}-${name}.json`;
  writeFileSync(file, `${serializeSave(run, Date.UTC(2026, 11, 25))}\n`);
  console.log(file);
}
