import { useState } from 'react';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { type GameProps, motionScale, useKeys, useLater, useLoop } from './shared';
import './axes.css';

/** The log's centre and the axe's reach on the svg; angle 0 faces the thrower, at the bottom. */
const CX = 100;
const CY = 92;

/** How far apart two angles are round the log, in degrees (0..180). */
export const arc = (a: number, b: number): number => {
  const d = (((a - b) % 360) + 360) % 360;
  return d > 180 ? 360 - d : d;
};

function Axe({ at, kind }: { readonly at: number; readonly kind: 'rival' | 'mine' | 'clash' }) {
  return (
    <g className={`axe ${kind}`} transform={`rotate(${at} ${CX} ${CY})`}>
      <rect className="axe-handle" x="96.5" y="142" width="7" height="44" rx="2" />
      <path className="axe-head" d="M92 136 L108 136 L111 150 L89 150 Z" />
      {kind === 'mine' && <circle className="axe-band" cx="100" cy="176" r="3" />}
    </g>
  );
}

/**
 * Axe Throw (spec 0111): the log turns with the rival's axes in it; each throw sticks at the bottom, where
 * the log faces you. Land within `gap` degrees of another axe and the throw clashes: the game ends. Each
 * throw turns the log faster (the periods come from the phase).
 */
function Axes({
  stuck,
  periods,
  finish,
}: GameProps & { readonly stuck: readonly number[]; readonly periods: readonly number[] }) {
  const { ctx } = useGame();
  const cfg = ctx.config.places.minigame.axes;
  const later = useLater();
  const [scale] = useState(motionScale);
  const [turn, setTurn] = useState(0);
  const [mine, setMine] = useState<number[]>([]);
  const [clash, setClash] = useState<number | null>(null);
  const over = clash !== null || mine.length >= cfg.throws;
  const period = periods[Math.min(mine.length, periods.length - 1)] ?? cfg.periodMs;

  useLoop(!over, (dt) => setTurn((t) => (t + (dt * 1000 * scale * 360) / period) % 360));

  const toss = (): void => {
    if (over) return;
    // Where the bottom of the screen meets the turning log, in the log's own degrees.
    const at = (360 - turn) % 360;
    const hit = [...stuck, ...mine].some((a) => arc(a, at) < cfg.gap);
    if (hit) {
      setClash(at);
      later(() => finish(mine.length), 1100);
      return;
    }
    const next = [...mine, at];
    setMine(next);
    if (next.length >= cfg.throws) later(() => finish(next.length), 1100);
  };
  useKeys((k) => {
    if (k === ' ' || k === 'Enter') toss();
  });

  const all = mine.length >= cfg.throws;
  return (
    <div className="panel-play">
      <svg
        className="panel-field axes-field"
        viewBox="0 0 200 216"
        role="img"
        aria-label={`A turning log with ${stuck.length} rival axes and ${mine.length} of yours in it`}
        onPointerDown={toss}
      >
        <g transform={`rotate(${turn} ${CX} ${CY})`}>
          {stuck.map((a, i) => (
            <Axe key={`r${i}`} at={a} kind="rival" />
          ))}
          {mine.map((a, i) => (
            <Axe key={`m${i}`} at={a} kind="mine" />
          ))}
          {clash !== null && <Axe at={clash} kind="clash" />}
          <circle className="log" cx={CX} cy={CY} r="52" />
          <circle className="log-ring" cx={CX} cy={CY} r="38" />
          <circle className="log-ring" cx={CX} cy={CY} r="22" />
          <circle className="log-ring" cx={CX} cy={CY} r="8" />
          <line className="log-ring" x1={CX} y1={CY - 52} x2={CX} y2={CY - 40} />
        </g>
        <path className="axes-aim" d={`M${CX - 6} 210 L${CX} 200 L${CX + 6} 210 Z`} />
      </svg>
      <div className="panel-tally axes-tally" aria-hidden="true">
        {Array.from({ length: cfg.throws }, (_, i) => (
          <span
            key={i}
            className={`tally ${i < mine.length ? 'hit' : i === mine.length && clash !== null ? 'bust' : ''}`}
          >
            {i === mine.length && clash !== null ? '×' : ''}
          </span>
        ))}
      </div>
      <p className="panel-status" aria-live="polite">
        {clash !== null
          ? `Clash! The axe struck another. ${mine.length} stuck.`
          : all
            ? `All ${cfg.throws} axes stuck!`
            : `Throw ${mine.length + 1} of ${cfg.throws}: ${mine.length} stuck.`}
      </p>
      <button className="btn primary" onClick={toss} disabled={over}>
        Throw (Space)
      </button>
    </div>
  );
}

export const axesUi: GameUi = {
  title: 'Axe Throw',
  rules:
    'A log turns on the wall with the rival’s axes in it. Throw when an open face turns to you: an axe that lands too close to another clashes and ends the game. Each throw turns the log faster.',
  reward: (cfg) =>
    `${cfg.axes.gold} gold for each axe that sticks, ${cfg.axes.allGold} if all ${cfg.axes.throws} stick`,
  verdict: (ph, cfg) => {
    const score = ph.state.score ?? 0;
    const gold = ph.state.net ?? 0;
    if (score >= cfg.axes.throws) return `All ${score} axes stuck: +${gold} gold.`;
    if (score === 0) return 'The first axe clashed. No gold.';
    return `${score} axes stuck before one clashed: +${gold} gold.`;
  },
  forfeit: 0,
  Play: ({ ph, finish }) =>
    ph.setup.game === 'axes' ? (
      <Axes stuck={ph.setup.stuck} periods={ph.setup.periods} finish={finish} />
    ) : null,
};
