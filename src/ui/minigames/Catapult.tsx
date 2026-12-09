import { useState } from 'react';
import { useGame } from '../store';
import { type GameProps, motionScale, useKeys, useLater, useLoop } from './shared';
import './catapult.css';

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

/** A stone's flight: from the arm's tip to where it lands, rising to `apex` (a share of the field height). */
interface Flight {
  readonly u: number;
  readonly land: number;
  readonly apex: number;
  readonly angle: number;
}

/** A stone that landed: where, whether it struck the tower, and its arc (drawn faint to aim the next one). */
interface Mark {
  readonly x: number;
  readonly hit: boolean;
  readonly apex: number;
  readonly angle: number;
}

/**
 * Catapult (spec 0059 step 6, spec 0110): 3 shots at a target; set angle and power, mind each shot's wind
 * (from the phase). The first hit wins and ends the game: the score is 1, or 0 after three misses. The arm
 * swings on release, the stone leaves a dotted trail, a landing puffs dust and a hit shakes the tower.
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
  const ARM = 40;
  const tip = (deg: number): { x: number; y: number } => {
    const r = (deg * Math.PI) / 180;
    return { x: x0 + Math.cos(r) * ARM, y: ground - 8 - Math.sin(r) * ARM };
  };
  /** The stone at `u` of a flight: straight from the tip to the landing, lifted by a parabola. */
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
  const loaded = tip(angle);
  const stone = flight ? at(flight, flight.u) : null;
  // When the game ends the verdict under the board says how it went.
  const status = over
    ? ''
    : flight
      ? 'Loose!'
      : last
        ? `${last.x < target ? 'Short. Try more power.' : 'Long. Try less power.'}`
        : 'Aim and throw. Keys: ↑↓ angle, ←→ power.';
  return (
    <div className={`panel-play cat-play ${hitAny ? 'is-hit' : ''}`}>
      <svg className="panel-field" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The catapult range">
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
          <rect className="cat-base" x="-22" y="-10" width="44" height="10" rx="2" />
          <circle className="cat-base" cx="-14" cy="0" r="5" />
          <circle className="cat-base" cx="14" cy="0" r="5" />
          <g key={`arm${marks.length}${flight ? 'f' : ''}`} className={`cat-arm-g ${flight ? 'throw' : ''}`}>
            <line
              className="cat-arm"
              x1="0"
              y1="-8"
              x2={Math.cos((angle * Math.PI) / 180) * ARM}
              y2={-8 - Math.sin((angle * Math.PI) / 180) * ARM}
            />
          </g>
        </g>
        {!flight && !over && <circle className="cat-stone loaded" cx={loaded.x} cy={loaded.y} r="7" />}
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
        {stone && <circle className="cat-stone" cx={stone.x} cy={stone.y} r="7" />}
        {hitAny && (
          <text className="cat-hit-text" x={fx(target)} y={ground - 66} textAnchor="middle">
            Hit!
          </text>
        )}
        <g className="cat-stones" transform="translate(40 46)">
          <text className="field-text">Stones</text>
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
        Throw (Space)
      </button>
    </div>
  );
}
