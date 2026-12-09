import { useState } from 'react';
import { useGame } from '../store';
import { type GameProps, motionScale, useKeys, useLater, useLoop } from './shared';

const W = 640;
const H = 260;
/** How far the wind carries a stone per point, as a share of the range; how close a hit lands. */
const WIND_CARRY = 0.04;
const HIT = 0.04;
/** Seconds a stone flies, at full motion. */
const FLIGHT = 1.2;

/** Where a stone lands, as a share of the range: power squared times sin 2θ, carried by the wind. */
export function landing(angle: number, power: number, wind: number): number {
  const rad = (angle * Math.PI) / 180;
  return (power / 100) ** 2 * Math.sin(2 * rad) + wind * WIND_CARRY;
}

/**
 * Catapult (spec 0059 step 6, spec 0110): 3 shots at a target; set angle and power, mind each shot's wind
 * (from the phase). The first hit wins and ends the game: the score is 1, or 0 after three misses.
 */
export function Catapult({
  target,
  wind,
  finish,
}: GameProps & { readonly target: number; readonly wind: readonly number[] }) {
  const { ctx } = useGame();
  const later = useLater();
  const shots = ctx.config.places.minigame.catapult.shots;
  const [scale] = useState(motionScale);
  const [angle, setAngle] = useState(45);
  const [power, setPower] = useState(60);
  const [shot, setShot] = useState(0);
  const [marks, setMarks] = useState<{ x: number; hit: boolean }[]>([]);
  const [flight, setFlight] = useState<{ u: number; land: number; apex: number } | null>(null);
  const w = wind[shot] ?? 0;
  const over = marks.length >= shots || marks.some((m) => m.hit);

  const land = (f: { land: number }): void => {
    const next = [...marks, { x: f.land, hit: Math.abs(f.land - target) <= HIT }];
    setMarks(next);
    setFlight(null);
    const hit = next[next.length - 1]?.hit ?? false;
    if (hit || next.length >= shots) later(() => finish(hit ? 1 : 0), 900);
    else setShot((n) => n + 1);
  };
  useLoop(flight !== null, (dt) => {
    if (!flight) return;
    const u = Math.min(1, flight.u + (dt * scale) / FLIGHT);
    if (u < 1) setFlight({ ...flight, u });
    else land(flight);
  });

  const fire = (): void => {
    if (flight || over) return;
    const rad = (angle * Math.PI) / 180;
    setFlight({ u: 0, land: landing(angle, power, w), apex: (power / 100) ** 2 * Math.sin(rad) ** 2 });
  };
  useKeys((k) => {
    if (k === ' ' || k === 'Enter') fire();
    if (flight) return;
    if (k === 'ArrowUp') setAngle((a) => Math.min(75, a + 1));
    if (k === 'ArrowDown') setAngle((a) => Math.max(15, a - 1));
    if (k === 'ArrowRight') setPower((p) => Math.min(100, p + 1));
    if (k === 'ArrowLeft') setPower((p) => Math.max(10, p - 1));
  });

  const x0 = 60;
  const span = W - 100;
  const ground = H - 40;
  const fx = (v: number): number => x0 + v * span;
  const last = marks[marks.length - 1];
  const rad = (angle * Math.PI) / 180;
  return (
    <div className="panel-play">
      <svg className="panel-field" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The catapult range">
        <rect className="field-ground" x="20" y="20" width={W - 40} height={H - 40} rx="6" />
        <line className="field-line faint" x1="20" y1={ground} x2={W - 20} y2={ground} />
        <g transform={`translate(${fx(target)} ${ground})`}>
          <rect className="target-tower" x={-HIT * span} y="-28" width={HIT * span * 2} height="28" />
          <path className="target-flag" d="M0 -28 L0 -46 L14 -40 L0 -34" />
        </g>
        <g transform={`translate(${x0} ${ground})`}>
          <rect className="catapult-base" x="-22" y="-10" width="44" height="10" />
          <line
            className="catapult-arm"
            x1="0"
            y1="-8"
            x2={Math.cos(rad) * 40}
            y2={-8 - Math.sin(rad) * 40}
          />
        </g>
        {marks.map((m, i) => (
          <circle key={i} className={`stone-mark ${m.hit ? 'hit' : ''}`} cx={fx(m.x)} cy={ground - 3} r="5" />
        ))}
        {flight && (
          <circle
            className="stone"
            cx={fx(flight.u * flight.land)}
            cy={ground - 8 - 4 * flight.apex * flight.u * (1 - flight.u) * (ground - 50)}
            r="7"
          />
        )}
        <text className="field-text" x={W - 40} y="46" textAnchor="end">
          Wind {w === 0 ? 'still' : `${w > 0 ? '→' : '←'} ${Math.abs(w)}`}
        </text>
      </svg>
      <div className="catapult-controls">
        <label>
          Angle {angle}°
          <input
            type="range"
            min="15"
            max="75"
            value={angle}
            disabled={!!flight}
            onChange={(e) => setAngle(Number(e.target.value))}
          />
        </label>
        <label>
          Power {power}
          <input
            type="range"
            min="10"
            max="100"
            value={power}
            disabled={!!flight}
            onChange={(e) => setPower(Number(e.target.value))}
          />
        </label>
      </div>
      <p className="panel-status" aria-live="polite">
        Shot {Math.min(shot + 1, shots)} of {shots}.{' '}
        {last
          ? last.hit
            ? 'A hit! The tower is struck.'
            : last.x < target
              ? 'Last stone: short.'
              : 'Last stone: long.'
          : 'Up and down set the angle, left and right the power.'}
      </p>
      <button className="btn primary" onClick={fire} disabled={!!flight || over}>
        Release (Space)
      </button>
    </div>
  );
}
