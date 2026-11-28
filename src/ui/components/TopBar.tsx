import { activeFloor, currentAct, teamSize } from '../../core';
import { useGame } from '../store';
import { Gold, Icon } from './Icon';

export function TopBar() {
  const { ctx, run, setOverlay, overlay } = useGame();
  if (!run) return null;
  const act = currentAct(ctx, run);
  const maxLives = ctx.config.run.lives;
  // Run floors over every act: act 2's map is floors 16 to 30 (spec 0014).
  const total = ctx.content.db.acts.reduce((n, a) => n + a.map.floors, 0);
  const floor = Math.min(activeFloor(run), total);
  return (
    <div className="topbar">
      <div className="brand">Marchwright</div>
      <div className="tb-act">
        <span className="tb-act-name">{act.name}</span>
        <span className="tb-floor">
          Floor <b>{floor}</b> of {total}
        </span>
        <span className="tb-track" aria-hidden="true">
          <span style={{ width: `${(floor / total) * 100}%` }} />
        </span>
      </div>
      <div className="tb-stats">
        <div className="lives" title={`Lives: ${run.lives} of ${maxLives}`}>
          {Array.from({ length: maxLives }, (_, i) => (
            <Icon key={i} name="heart" size={24} className={i < run.lives ? 'heart on' : 'heart'} />
          ))}
        </div>
        <div className="gold" title="Gold">
          <Gold amount={run.gold} size={24} />
        </div>
        <div className="tb-team" title="Units allowed on the board">
          <Icon name="banner" size={20} /> Team {teamSize(ctx, run)}
        </div>
      </div>
      <div className="spacer" />
      {run.phase.kind === 'map' && (
        <button
          className={`btn ${overlay === 'warband' ? 'active' : ''}`}
          onClick={() => setOverlay(overlay === 'warband' ? null : 'warband')}
        >
          <Icon name="banner" size={18} /> Warband <kbd>W</kbd>
        </button>
      )}
      {run.phase.kind !== 'battle' && (
        <button
          className={`btn ${overlay === 'library' ? 'active' : ''}`}
          onClick={() => setOverlay(overlay === 'library' ? null : 'library')}
        >
          <Icon name="swords" size={18} /> Library <kbd>L</kbd>
        </button>
      )}
      <button
        className={`btn ${overlay === 'recipes' ? 'active' : ''}`}
        onClick={() => setOverlay(overlay === 'recipes' ? null : 'recipes')}
      >
        <Icon name="book" size={18} /> Recipes <kbd>R</kbd>
      </button>
      <span className="tb-seed">Seed {run.seed}</span>
    </div>
  );
}
