import { useState } from 'react';
import { Gold } from '../components/Icon';
import { useGame } from '../store';
import { motionScale, useKeys, useLoop } from './shared';

const W = 600;
const H = 220;
/** Seconds the coin shows before the shuffle; the first round's swap time, each round 3/4 of the last. */
const SHOW = 1.1;
const SWAP = 0.6;

type Round = { readonly start: number; readonly swaps: readonly (readonly number[])[] };

/** Each cup's place (0 to 2) `t` seconds into a round's shuffle, mid swap cups gliding with a lift. */
function cupsAt(round: Round, cups: number, t: number, swap: number): { x: number; lift: number }[] {
  const slot = Array.from({ length: cups }, (_, i) => i);
  const k = Math.floor(t / swap);
  for (let i = 0; i < Math.min(k, round.swaps.length); i++) {
    const [a, b] = round.swaps[i] ?? [];
    const ca = slot.indexOf(a ?? -1);
    const cb = slot.indexOf(b ?? -1);
    if (ca >= 0 && cb >= 0) [slot[ca], slot[cb]] = [b ?? 0, a ?? 0];
  }
  const out = slot.map((s) => ({ x: s, lift: 0 }));
  const cur = round.swaps[k];
  if (cur && k < round.swaps.length) {
    const u = (t - k * swap) / swap;
    const e = u * u * (3 - 2 * u);
    const [a = 0, b = 0] = cur;
    const ca = slot.indexOf(a);
    const cb = slot.indexOf(b);
    if (ca >= 0) out[ca] = { x: a + (b - a) * e, lift: Math.sin(u * Math.PI) };
    if (cb >= 0) out[cb] = { x: b + (a - b) * e, lift: -Math.sin(u * Math.PI) };
  }
  return out;
}

/**
 * Shell game (spec 0059 step 6): watch the coin under 3 cups, the cups swap (moves from the phase, faster
 * each round), pick a cup. Each pick goes to the core; between rounds you go on or cash out.
 */
export function Shell({ rounds, round }: { readonly rounds: readonly Round[]; readonly round: number }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.shell;
  const [scale] = useState(motionScale);
  /** The round on the table: behind `round` right after a win, until you go on. */
  const [live, setLive] = useState(round);
  const [t, setT] = useState(0);
  const cur = rounds[live];
  const swap = (SWAP * 0.75 ** live) / scale;
  const shuffleEnd = SHOW + (cur?.swaps.length ?? 0) * swap;
  const won = live < round;
  const picking = !won && t >= shuffleEnd;
  useLoop(!won && !picking, (dt) => setT((v) => v + dt));

  const banked = round > 0 ? (cfg.gold[round - 1] ?? 0) : 0;
  const pick = (slot: number): void => {
    if (!picking) return;
    dispatch({ type: 'minigameStep', choice: slot as 0 | 1 | 2 });
  };
  const goOn = (): void => {
    setLive(round);
    setT(0);
  };
  const cash = (): void => void dispatch({ type: 'minigameStep', choice: 'stop' });
  useKeys((k) => {
    if (picking && ['1', '2', '3'].includes(k)) pick(Number(k) - 1);
    if (won && k === ' ') goOn();
    if (round > 0 && k === 'c') cash();
  });

  if (!cur) return null;
  const pos = t < SHOW ? cupsAt(cur, cfg.cups, 0, swap) : cupsAt(cur, cfg.cups, t - SHOW, swap);
  const coinCup = cur.start;
  const reveal = t < SHOW * 0.8 || won;
  const xOf = (slot: number): number => W / 2 + (slot - (cfg.cups - 1) / 2) * 170;
  const coinSlot = pos[coinCup]?.x ?? 0;
  return (
    <div className="panel-play">
      <svg className="panel-field" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Three cups on a table">
        <rect className="field-ground" x="20" y="20" width={W - 40} height={H - 40} rx="6" />
        {reveal && <circle className="shell-coin" cx={xOf(coinSlot)} cy={H - 62} r="13" />}
        {pos.map((p, i) => (
          <g
            key={i}
            className={picking ? 'shell-pick' : undefined}
            onClick={() => pick(Math.round(p.x))}
            transform={`translate(${xOf(p.x)} ${H - 60 - (reveal && i === coinCup ? 46 : 0) - p.lift * 18})`}
          >
            <path className="shell-cup" d="M-40 10 L-28 -58 L28 -58 L40 10 Z" />
            <rect className="shell-cup-rim" x="-44" y="6" width="88" height="8" rx="3" />
          </g>
        ))}
      </svg>
      <p className="panel-status" aria-live="polite">
        Round {live + 1} of {rounds.length}.{' '}
        {won
          ? 'Found it!'
          : picking
            ? 'Which cup? Click it, or press 1, 2 or 3.'
            : t < SHOW
              ? 'Mark the coin…'
              : 'Watch the cups…'}
      </p>
      <div className="minigame-actions">
        {picking &&
          Array.from({ length: cfg.cups }, (_, s) => (
            <button key={s} className="btn primary" onClick={() => pick(s)} autoFocus={s === 0}>
              Cup {s + 1}
            </button>
          ))}
        {won && (
          <button className="btn primary" onClick={goOn} autoFocus>
            Next round for <Gold amount={cfg.gold[round] ?? 0} size={16} />
          </button>
        )}
        {round > 0 && (
          <button className="btn" onClick={cash}>
            Cash out <Gold amount={banked} size={16} /> (C)
          </button>
        )}
      </div>
    </div>
  );
}
