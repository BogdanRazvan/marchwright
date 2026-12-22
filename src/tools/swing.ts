/**
 * Swing finder (scratch analysis, not a gate): npm exec tsx src/tools/swing.ts -- --runs 100 --seed 1 --out f.json
 * Plays bot runs. At every map fork it plays the rest of the run once per road, and at every event it
 * plays it once per choice, so each option is compared with its siblings from the same state. Records
 * per option: tries, wins, and the health, gold and warband power right after the place is done.
 */
import { writeFileSync } from 'node:fs';
import {
  applyAction,
  choices,
  eventChoices,
  newRun,
  pickable,
  teamPower,
  type PlayerAction,
  type RunState,
} from '../core';
import { createGameCtx } from '../content';
import { botStep, playRun, type BotLog } from './bot';

const args = process.argv.slice(2);
const num = (name: string, d: number): number => {
  const i = args.indexOf(`--${name}`);
  const v = i >= 0 ? Number(args[i + 1]) : NaN;
  return Number.isFinite(v) ? v : d;
};
const runs = num('runs', 50);
const seed0 = num('seed', 1);
const out = args[args.indexOf('--out') + 1] ?? 'swing.json';

const ctx = createGameCtx();
type Acc = {
  n: number;
  wins: number;
  dWin: number;
  dHp: number;
  dGold: number;
  dPow: number;
  dHp2: number[];
};
const acc = new Map<string, Acc>();
const add = (k: string, won: number, d: { win: number; hp: number; gold: number; pow: number }) => {
  const a = acc.get(k) ?? { n: 0, wins: 0, dWin: 0, dHp: 0, dGold: 0, dPow: 0, dHp2: [] };
  a.n++;
  a.wins += won;
  a.dWin += d.win;
  a.dHp += d.hp;
  a.dGold += d.gold;
  a.dPow += d.pow;
  a.dHp2.push(d.hp);
  acc.set(k, a);
};

const power = (s: RunState): number => teamPower(ctx, s.units) + s.inventory.length * 2;
const done = (s: RunState): RunState => {
  // Step the bot until the place is over: back on the map (or the run ended).
  const log: BotLog = { picks: [] };
  const len = s.path.length;
  for (let i = 0; i < 400 && s.phase.kind !== 'ended'; i++) {
    if (s.phase.kind === 'map' && !s.evolution && s.path.length >= len) return s;
    s = botStep(ctx, s, log);
  }
  return s;
};
const won = (s: RunState): number => {
  const f = playRun(ctx, s).final;
  return f.phase.kind === 'ended' && f.phase.outcome === 'victory' ? 1 : 0;
};
const tryAct = (s: RunState, a: PlayerAction): RunState | null => {
  const r = applyAction(ctx, s, a);
  return r.ok ? r.state : null;
};

type Branch = { key: string; win: number; hp: number; gold: number; pow: number };
const compare = (bs: Branch[]) => {
  if (bs.length < 2) return;
  const m = (f: (b: Branch) => number) => bs.reduce((n, b) => n + f(b), 0) / bs.length;
  const mw = m((b) => b.win);
  const mh = m((b) => b.hp);
  const mg = m((b) => b.gold);
  const mp = m((b) => b.pow);
  for (const b of bs)
    add(b.key, b.win, { win: b.win - mw, hp: b.hp - mh, gold: b.gold - mg, pow: b.pow - mp });
};

for (let r = 0; r < runs; r++) {
  let s = newRun(ctx, seed0 + r);
  const log: BotLog = { picks: [] };
  for (let step = 0; step < 5000 && s.phase.kind !== 'ended'; step++) {
    const ph = s.phase;
    if (ph.kind === 'map' && !s.site && !s.evolution) {
      const bs: Branch[] = [];
      for (const id of choices(s)) {
        const t = s.map.nodes[id]?.type ?? '?';
        const entered = tryAct(s, { type: 'chooseNode', node: id });
        if (!entered) continue;
        const e = entered.phase;
        const key = `node ${t}${e.kind === 'event' ? ` / ${e.event}` : e.kind === 'minigame' ? ` / ${e.game}` : ''}`;
        const after = done(entered);
        bs.push({ key, win: won(after), hp: after.health, gold: after.gold, pow: power(after) });
      }
      compare(bs);
    } else if (ph.kind === 'event' && ph.chosen === null) {
      const cards = eventChoices(ctx, s, ph);
      const bs: Branch[] = [];
      cards.forEach((c, i) => {
        const units = c.pick ? pickable(ctx, s, c) : [];
        const gives = c.outcomes.some(
          (o) => o.kind === 'sellPicked' || o.kind === 'losePicked' || o.kind === 'gamble',
        );
        const sorted = [...units].sort((a, b) => teamPower(ctx, [b]) - teamPower(ctx, [a]) || a.uid - b.uid);
        const count = c.count ?? 1;
        const pick = gives ? sorted.slice(-count) : sorted.slice(0, count);
        const a: PlayerAction =
          count > 1
            ? { type: 'eventChoose', index: i, uids: pick.map((u) => u.uid) }
            : { type: 'eventChoose', index: i, ...(pick[0] ? { uid: pick[0].uid } : {}) };
        const next = tryAct(s, a);
        if (!next) return;
        const title = c.label.split(/[:(]/)[0]!.trim().slice(0, 40);
        const after = done(next);
        bs.push({
          key: `event ${ph.event} :: ${title}`,
          win: won(after),
          hp: after.health,
          gold: after.gold,
          pow: power(after),
        });
      });
      compare(bs);
    }
    s = botStep(ctx, s, log);
  }
  process.stderr.write(`run ${seed0 + r} done\n`);
}
writeFileSync(out, JSON.stringify(Object.fromEntries(acc)));
