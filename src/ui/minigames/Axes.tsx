import { useState } from 'react';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { type GameProps, motionScale, useKeys, useLater, useLoop } from './shared';
import './axes.css';

/** The log's centre and the axe's reach on the svg; angle 0 faces the thrower, at the bottom. */
const CX = 100;
const CY = 92;
/** How long a thrown axe flies, in ms; matches `axe-fly` in axes.css. The log holds still meanwhile. */
const FLIGHT_MS = 150;

/** How far apart two angles are round the log, in degrees (0..180). */
export const arc = (a: number, b: number): number => {
  const d = (((a - b) % 360) + 360) % 360;
  return d > 180 ? 360 - d : d;
};

function Axe({
  at,
  kind,
  struck = false,
  glance = 0,
}: {
  readonly at: number;
  readonly kind: 'rival' | 'mine' | 'clash';
  readonly struck?: boolean;
  /** A clashing axe glances off: knocked this many degrees aside and hanging out of the wood. */
  readonly glance?: number;
}) {
  const knocked = glance ? `rotate(${glance} ${CX} 140) translate(0 9)` : undefined;
  return (
    <g className={`axe ${kind} ${struck ? 'struck' : ''}`} transform={`rotate(${at} ${CX} ${CY})`}>
      <g transform={knocked}>
        {/* The flight: a thrown axe comes up from the thrower and bites into the log (CSS, on mount). */}
        <g className="axe-fly">
          <rect className="axe-handle" x="96.5" y="142" width="7" height="44" rx="2" />
          <path className="axe-head" d="M92 136 L108 136 L111 150 L89 150 Z" />
          {kind !== 'rival' && <circle className="axe-band" cx="100" cy="176" r="3" />}
        </g>
      </g>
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
  // The axe the clashing throw struck, so the board shows what it hit.
  const [struck, setStruck] = useState<number | null>(null);
  // While an axe flies the log holds still, so the axe flies straight and bites where it was aimed.
  const [flying, setFlying] = useState(false);
  const over = clash !== null || mine.length >= cfg.throws;
  const period = periods[Math.min(mine.length, periods.length - 1)] ?? cfg.periodMs;

  useLoop(!over && !flying, (dt) => setTurn((t) => (t + (dt * 1000 * scale * 360) / period) % 360));

  const toss = (): void => {
    if (over || flying) return;
    setFlying(true);
    later(() => setFlying(false), FLIGHT_MS);
    // Where the bottom of the screen meets the turning log, in the log's own degrees.
    const at = (360 - turn) % 360;
    const all = [...stuck, ...mine];
    const near = all.reduce<number | null>(
      (best, a) => (arc(a, at) < cfg.gap && (best === null || arc(a, at) < arc(best, at)) ? a : best),
      null,
    );
    if (near !== null) {
      setClash(at);
      setStruck(near);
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
  // Alternating class names restart the log's knock on every hit without remounting the axes in it.
  // The clashing axe glances away from the one it struck.
  const glance =
    clash !== null && struck !== null ? (((clash - struck + 540) % 360) - 180 >= 0 ? 16 : -16) : 0;
  const knock = clash !== null ? 'clashed' : mine.length > 0 ? `knock-${mine.length % 2}` : '';
  return (
    <div className="panel-play axes-play">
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
      <svg
        className={`panel-field axes-field ${knock}`}
        viewBox="0 0 200 216"
        role="img"
        aria-label={`A turning log with ${stuck.length} rival axes and ${mine.length} of yours in it`}
        onPointerDown={toss}
      >
        <g className="axes-log">
          <g transform={`rotate(${turn} ${CX} ${CY})`}>
            {stuck.map((a, i) => (
              <Axe key={`r${i}`} at={a} kind="rival" struck={struck === a} />
            ))}
            {mine.map((a, i) => (
              <Axe key={`m${i}`} at={a} kind="mine" struck={struck === a} />
            ))}
            {clash !== null && <Axe at={clash} kind="clash" glance={glance} />}
            <circle className="log" cx={CX} cy={CY} r="52" />
            <circle className="log-ring" cx={CX} cy={CY} r="38" />
            <circle className="log-ring" cx={CX} cy={CY} r="22" />
            <circle className="log-ring" cx={CX} cy={CY} r="8" />
            <line className="log-ring" x1={CX} y1={CY - 52} x2={CX} y2={CY - 40} />
          </g>
        </g>
        <path className="axes-aim" d={`M${CX - 6} 210 L${CX} 200 L${CX + 6} 210 Z`} />
        {mine.length > 0 && clash === null && (
          <text key={mine.length} className="axes-gain" x={CX + 14} y={206}>
            +{all ? cfg.allGold - (cfg.throws - 1) * cfg.gold : cfg.gold}
          </text>
        )}
      </svg>
      <p
        className={`panel-status ${clash !== null ? 'axes-bad' : all ? 'axes-good' : ''}`}
        aria-live="polite"
      >
        {clash !== null
          ? mine.length === 0
            ? 'Clash! No axe stuck.'
            : `Clash! ${mine.length} stuck.`
          : all
            ? `All ${cfg.throws} stuck!`
            : `Throw ${mine.length + 1} of ${cfg.throws}. Aim for open wood.`}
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
    'A log turns with the rival’s axes in it. Throw when open wood faces you: land too close to another axe and it clashes, ending the game. The log speeds up with each throw.',
  reward: (cfg) =>
    `${cfg.axes.gold} gold an axe that sticks, ${cfg.axes.allGold} if all ${cfg.axes.throws} stick.`,
  verdict: (ph, cfg) => {
    const score = ph.state.score ?? 0;
    if (score >= cfg.axes.throws) return `All ${score} axes stuck.`;
    if (score === 0) return 'The first axe clashed. No gold.';
    return `${score} axe${score === 1 ? '' : 's'} stuck, then one clashed.`;
  },
  forfeit: 0,
  Play: ({ ph, finish }) =>
    ph.setup.game === 'axes' ? (
      <Axes stuck={ph.setup.stuck} periods={ph.setup.periods} finish={finish} />
    ) : null,
};
