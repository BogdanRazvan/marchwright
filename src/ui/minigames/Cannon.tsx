import { useState } from 'react';
import { useGame } from '../store';
import { type GameProps, motionScale, useKeys, useLater, useLoop } from './shared';
import './cannon.css';

const W = 640;
const H = 260;
/** How far the wind carries a ball per point, as a share of the range; how close a hit lands. */
const WIND_CARRY = 0.04;
const HIT = 0.04;
/** Seconds a ball flies, at full motion. */
const FLIGHT = 1.2;

/** Where a ball lands, as a share of the range: power squared times sin 2θ, carried by the wind. */
export function landing(angle: number, power: number, wind: number): number {
  const rad = (angle * Math.PI) / 180;
  return (power / 100) ** 2 * Math.sin(2 * rad) + wind * WIND_CARRY;
}

/** A ball's flight: from the muzzle to where it lands, rising to `apex` (a share of the field height). */
interface Flight {
  readonly u: number;
  readonly land: number;
  readonly apex: number;
  readonly angle: number;
}

/** A ball that landed: where, whether it struck the tower, and its arc (drawn faint to aim the next one). */
interface Mark {
  readonly x: number;
  readonly hit: boolean;
  readonly apex: number;
  readonly angle: number;
}

/**
 * The Cannon (spec 0059 step 6, spec 0110; the game id stays `catapult`): 3 shots at a target; set angle and
 * power, mind each shot's wind (from the phase). The first hit wins and ends the game: the score is 1, or 0
 * after three misses. The barrel kicks back with a puff of smoke, the ball leaves a dotted trail, a landing
 * puffs dust and a hit shakes the tower.
 */
export function Cannon({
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
  const [marks, setMarks] = useState<Mark[]>([]);
  const [flight, setFlight] = useState<Flight | null>(null);
  const w = wind[shot] ?? 0;
  const hitAny = marks.some((m) => m.hit);
  const over = marks.length >= shots || hitAny;

  const land = (f: Flight): void => {
    const next = [
      ...marks,
      { x: f.land, hit: Math.abs(f.land - target) <= HIT, apex: f.apex, angle: f.angle },
    ];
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
    setFlight({ u: 0, land: landing(angle, power, w), apex: (power / 100) ** 2 * Math.sin(rad) ** 2, angle });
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
  /** The barrel turns on its trunnion, `PIVOT` above the ground; the ball leaves the muzzle, `BARREL` out. */
  const PIVOT = 16;
  const BARREL = 40;
  const tip = (deg: number): { x: number; y: number } => {
    const r = (deg * Math.PI) / 180;
    return { x: x0 + Math.cos(r) * BARREL, y: ground - PIVOT - Math.sin(r) * BARREL };
  };
  /** The ball at `u` of a flight: straight from the muzzle to the landing, lifted by a parabola. */
  const at = (f: { land: number; apex: number; angle: number }, u: number): { x: number; y: number } => {
    const t = tip(f.angle);
    return {
      x: t.x + u * (fx(f.land) - t.x),
      y: t.y + u * (ground - 3 - t.y) - 4 * f.apex * u * (1 - u) * (ground - 50),
    };
  };
  const arc = (f: { land: number; apex: number; angle: number }, to: number): string => {
    const n = Math.max(2, Math.ceil(to * 24));
    return Array.from({ length: n + 1 }, (_, k) => {
      const p = at(f, (to * k) / n);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
  };
  const last = marks[marks.length - 1];
  const muzzle = tip(angle);
  const stone = flight ? at(flight, flight.u) : null;
  // When the game ends the verdict under the board says how it went.
  const status = over
    ? ''
    : flight
      ? 'Fire!'
      : last
        ? `${last.x < target ? 'Short. Try more power.' : 'Long. Try less power.'}`
        : 'Aim and fire. Keys: ↑↓ angle, ←→ power.';
  return (
    <div className={`panel-play cat-play ${hitAny ? 'is-hit' : ''}`}>
      <svg className="panel-field" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The cannon range">
        <rect className="field-ground" x="20" y="20" width={W - 40} height={H - 40} rx="6" />
        <line className="field-line faint" x1="20" y1={ground} x2={W - 20} y2={ground} />
        {marks.map((m, i) => (
          <polyline
            key={`arc${i}`}
            className={`cat-arc ${i === marks.length - 1 ? 'last' : ''}`}
            points={arc({ land: m.x, apex: m.apex, angle: m.angle }, 1)}
          />
        ))}
        <g transform={`translate(${fx(target)} ${ground})`}>
          <g key={hitAny ? 'struck' : 'up'} className={`cat-tower ${hitAny ? 'struck' : ''}`}>
            <rect className="cat-tower-body" x={-HIT * span} y="-28" width={HIT * span * 2} height="28" />
            <path
              className="cat-tower-top"
              d={`M${-HIT * span} -28 v-6 h6 v6 h${HIT * span - 9} v-6 h6 v6 h${HIT * span - 9} v-6 h6 v6`}
            />
            {hitAny && <path className="cat-crack" d="M-4 -28 L2 -20 L-3 -13 L3 -4" />}
            <path className={`cat-flag ${hitAny ? 'down' : ''}`} d="M0 -34 L0 -52 L14 -46 L0 -40" />
          </g>
        </g>
        <g transform={`translate(${x0} ${ground})`}>
          <path className="can-trail" d="M-34 0 L-6 -18 L10 -18 L14 -6 L4 0 Z" />
          <g transform={`translate(0 ${-PIVOT}) rotate(${-angle})`}>
            <g
              key={`barrel${marks.length}${flight ? 'f' : ''}`}
              className={`can-barrel ${flight ? 'fire' : ''}`}
            >
              <circle className="can-iron" cx="-13" cy="0" r="4" />
              <path className="can-iron" d={`M-11 -8 L${BARREL - 4} -5.5 L${BARREL - 4} 5.5 L-11 8 Z`} />
              <rect className="can-iron" x={BARREL - 6} y="-7.5" width="7" height="15" rx="1.5" />
              <line className="can-band" x1="2" y1="-7.4" x2="2" y2="7.4" />
              <line className="can-band" x1="18" y1="-6.6" x2="18" y2="6.6" />
            </g>
          </g>
          <g className="can-wheel" transform="translate(0 -11)">
            <circle r="11" />
            <path d="M-11 0 H11 M0 -11 V11 M-7.8 -7.8 L7.8 7.8 M-7.8 7.8 L7.8 -7.8" />
            <circle className="can-hub" r="3" />
          </g>
        </g>
        {flight && (
          <g
            key={`smoke${marks.length}`}
            className="can-smoke"
            transform={`translate(${muzzle.x} ${muzzle.y})`}
          >
            <circle r="7" />
            <circle cx="9" cy="-6" r="6" />
            <circle cx="4" cy="-13" r="5" />
          </g>
        )}
        {flight && <polyline className="cat-trail" points={arc(flight, flight.u)} />}
        {marks.map((m, i) => (
          <g key={i} transform={`translate(${fx(m.x)} ${ground - 3})`}>
            <circle className={`cat-mark ${m.hit ? 'hit' : 'miss'}`} r="5" />
            <text
              className="cat-mark-n"
              y={-12 - 12 * marks.slice(0, i).filter((o) => Math.abs(fx(o.x) - fx(m.x)) < 14).length}
              textAnchor="middle"
            >
              {i + 1}
            </text>
            {i === marks.length - 1 && (
              <g className={`cat-puff ${m.hit ? 'hit' : ''}`}>
                <circle r="10" />
                <circle r="16" />
              </g>
            )}
          </g>
        ))}
        {stone && <circle className="cat-stone" cx={stone.x} cy={stone.y} r="6" />}
        {hitAny && (
          <text className="cat-hit-text" x={fx(target)} y={ground - 66} textAnchor="middle">
            Hit!
          </text>
        )}
        <g className="cat-stones" transform="translate(40 46)">
          <text className="field-text">Shots</text>
          {Array.from({ length: shots }, (_, i) => (
            <circle
              key={i}
              className={`cat-pip ${i < marks.length ? (marks[i]?.hit ? 'hit' : 'used') : ''}`}
              cx={82 + i * 18}
              cy="-6"
              r="6"
            />
          ))}
        </g>
        <text className="field-text cat-wind" x={W - 40} y="46" textAnchor="end">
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
            disabled={!!flight || over}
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
            disabled={!!flight || over}
            onChange={(e) => setPower(Number(e.target.value))}
          />
        </label>
      </div>
      {!over && (
        <p className="panel-status" aria-live="polite">
          <span className={last?.hit ? 'gain' : last && !flight ? 'loss' : ''}>{status}</span>
        </p>
      )}
      <button className="btn primary" onClick={fire} disabled={!!flight || over}>
        Fire (Space)
      </button>
    </div>
  );
}
