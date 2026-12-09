import { useRef, useState } from 'react';
import { useGame } from '../store';
import { type GameProps, motionScale, sweep, useKeys, useLater, useLoop } from './shared';

const W = 640;
const H = 150;

/**
 * Archery range (spec 0059 step 6, spec 0110): shoot until your lives run out; each miss costs one. Loose
 * as the moving target crosses the line. Each target's start and speed come from the phase (each a little
 * faster); a hit is within the window either side of the line. The score is the hits.
 */
export function Archery({
  shots,
  finish,
}: GameProps & { readonly shots: readonly { readonly start: number; readonly speed: number }[] }) {
  const { ctx } = useGame();
  const later = useLater();
  const cfg = ctx.config.places.minigame.archery;
  const [hits, setHits] = useState<boolean[]>([]);
  /** Set the moment a shot is loosed, so a second press in the same frame can't count twice. */
  const busy = useRef(false);
  const [pause, setPause] = useState(false);
  const [t, setT] = useState(0);
  const [scale] = useState(motionScale);
  // While a shot's result shows, it is still that shot on the lane.
  const shot = pause ? hits.length - 1 : hits.length;
  const cur = shots[shot];
  const pos = cur ? sweep(cur.start * 2 + t * cur.speed * scale) : 0.5;
  const misses = hits.filter((h) => !h).length;
  const score = hits.length - misses;
  const over = misses >= cfg.lives || hits.length >= shots.length;

  useLoop(!pause && !over, (dt) => setT((v) => v + dt));

  const loose = (): void => {
    if (busy.current || pause || over || !cur) return;
    busy.current = true;
    const hit = Math.abs(pos - 0.5) <= cfg.window;
    const next = [...hits, hit];
    setHits(next);
    setPause(true);
    later(() => {
      const missed = next.filter((h) => !h).length;
      if (missed >= cfg.lives || next.length >= shots.length) finish(next.length - missed);
      else {
        setT(0);
        setPause(false);
        busy.current = false;
      }
    }, 800);
  };
  useKeys((k) => {
    if (k === ' ' || k === 'Enter') loose();
  });

  const tx = 50 + pos * (W - 100);
  const band = cfg.window * (W - 100);
  const last = hits[hits.length - 1];
  return (
    <div className="panel-play">
      <svg className="panel-field" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The archery lane">
        <rect className="field-ground" x="20" y="20" width={W - 40} height={H - 40} rx="6" />
        <rect className="field-band" x={W / 2 - band} y="24" width={band * 2} height={H - 48} />
        <line className="field-line" x1={W / 2} y1="22" x2={W / 2} y2={H - 22} />
        <g transform={`translate(${tx} ${H / 2})`}>
          <circle className="target-ring" r="26" />
          <circle className="target-ring inner" r="16" />
          <circle className="target-eye" r="6" />
        </g>
      </svg>
      <p className="panel-status" aria-live="polite">
        {score} hit{score === 1 ? '' : 's'}, {cfg.lives - misses} miss{cfg.lives - misses === 1 ? '' : 'es'}{' '}
        left.{' '}
        {pause && last !== undefined
          ? last
            ? 'A hit!'
            : 'A miss.'
          : 'Loose as the target crosses the line.'}
      </p>
      <div className="panel-tally" aria-label={`Lives left: ${cfg.lives - misses} of ${cfg.lives}`}>
        {Array.from({ length: cfg.lives }, (_, i) => (
          <span key={i} className={`tally ${i < cfg.lives - misses ? 'hit' : 'miss'}`} />
        ))}
      </div>
      <button className="btn primary" onClick={loose} disabled={pause || over} autoFocus>
        Loose (Space)
      </button>
    </div>
  );
}
