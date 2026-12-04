import { useState } from 'react';
import { UnitFigure } from '../components/info';
import { useGame } from '../store';
import { ARENA_THEMES, ARENA_THEME_IDS, isArenaTheme, type ArenaThemeId } from '../../render3d/arenaThemes';
import { getDevArena, setDevArena } from '../devArena';

/** Development only: pin the arena the next runs fight on (the act's own pick when left on random). */
function DevArenaPick() {
  const [arena, setArena] = useState<ArenaThemeId | null>(getDevArena);
  return (
    <label className="seed-input">
      <span>Arena (dev)</span>
      <select
        value={arena ?? ''}
        onChange={(e) => {
          const v = e.target.value;
          const id = isArenaTheme(v) ? v : null;
          setDevArena(id);
          setArena(id);
        }}
      >
        <option value="">Act's random arena</option>
        {ARENA_THEME_IDS.map((id) => (
          <option key={id} value={id}>
            {ARENA_THEMES[id].name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A marching column on the horizon: the first commons of each faction, in silhouette. */
function MarchingColumn() {
  const { ctx } = useGame();
  const units = Object.values(ctx.content.db.units)
    .filter((u) => u.pool === 'player' && u.stars === 1)
    .slice(0, 9);
  return (
    <div className="march" aria-hidden="true">
      {units.map((u, i) => (
        <span key={u.id} className="march-unit" style={{ '--i': i } as React.CSSProperties}>
          <UnitFigure def={u.id} size={150} animate={false} />
        </span>
      ))}
    </div>
  );
}

/** Embers drifting up from the campfires below the ridge (fixed pattern, so it never re-shuffles). */
const EMBERS = Array.from({ length: 28 }, (_, i) => {
  const r = (n: number): number => (((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1) + 1) % 1;
  return {
    x: `${4 + r(1) * 92}%`,
    delay: `${-r(2) * 14}s`,
    dur: `${9 + r(3) * 8}s`,
    size: `${2 + r(4) * 3.5}px`,
    drift: `${(r(5) - 0.5) * 140}px`,
  };
});

function Embers() {
  return (
    <div className="embers" aria-hidden="true">
      {EMBERS.map((e, i) => (
        <i
          key={i}
          style={
            {
              left: e.x,
              animationDelay: e.delay,
              animationDuration: e.dur,
              '--s': e.size,
              '--dx': e.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function TitleScreen() {
  const { hasSave, notice, startNew, continueRun, setOverlay } = useGame();
  const [seed, setSeed] = useState('');
  const parsed = seed.trim() === '' ? undefined : Number.parseInt(seed, 10);
  const seedOk = parsed === undefined || (Number.isFinite(parsed) && parsed >= 0);
  return (
    <div className="title-screen">
      <div className="title-sky" aria-hidden="true" />
      <Embers />
      <MarchingColumn />
      <div className="title-card">
        <h1 className="title">Marchwright</h1>
        <div className="title-rule" aria-hidden="true">
          <i />
        </div>
        <p className="title-tagline">
          Lead a warband up the Ember Marches. Place your units, let the battle play out, grow stronger.
        </p>
        {notice && <div className="warn-banner">{notice}</div>}
        <div className="title-buttons">
          {hasSave && (
            <button className="btn primary big" onClick={() => void continueRun()} autoFocus>
              Continue
            </button>
          )}
          <button
            className={`btn big ${hasSave ? '' : 'primary'}`}
            disabled={!seedOk}
            onClick={() => startNew(parsed)}
          >
            New run
          </button>
          <label className="seed-input">
            <span>Seed (optional)</span>
            <input
              value={seed}
              onChange={(e) => setSeed(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="random"
            />
          </label>
          {import.meta.env.DEV && <DevArenaPick />}
        </div>
        {hasSave && <p className="dim small">Starting a new run replaces your saved run.</p>}
        <div className="title-extra">
          <button className="btn title-library" onClick={() => setOverlay('library')}>
            Character library <kbd>L</kbd>
          </button>
          <button className="btn title-library" onClick={() => setOverlay('history')}>
            Run history
          </button>
          <button className="btn title-library" onClick={() => setOverlay('settings')}>
            Settings
          </button>
        </div>
      </div>
    </div>
  );
}
