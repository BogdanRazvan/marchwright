import { activeFloor, currentAct, teamSize } from '../../core';
import { useGame } from '../store';
import { Gold, Icon } from './Icon';

/**
 * The run's status and the panel buttons. The top bar shows them on most screens; the map writes them in
 * its margins instead (spec 0062).
 */
export function TopBar() {
  const { run } = useGame();
  if (!run) return null;
  return (
    <div className="topbar">
      <div className="brand">Marchwright</div>
      <ActFloor />
      <RunStats />
      <div className="spacer" />
      <PanelButtons />
      <span className="tb-seed">Seed {run.seed}</span>
    </div>
  );
}

/** The act's name and the floor of the run, with a progress line. */
export function ActFloor() {
  const { ctx, run } = useGame();
  if (!run) return null;
  const act = currentAct(ctx, run);
  // Run floors over every act: act 2's map is floors 16 to 30 (spec 0014).
  const total = ctx.content.db.acts.reduce((n, a) => n + a.map.floors, 0);
  const floor = Math.min(activeFloor(run), total);
  return (
    <div className="tb-act">
      <span className="tb-act-name">{act.name}</span>
      <span className="tb-floor">
        Floor <b>{floor}</b> of {total}
      </span>
      <span className="tb-track" aria-hidden="true">
        <span style={{ width: `${(floor / total) * 100}%` }} />
      </span>
    </div>
  );
}

/** Health, gold, the caravan cart and team size. */
export function RunStats() {
  const { ctx, run } = useGame();
  if (!run) return null;
  const maxHealth = ctx.config.run.health;
  return (
    <div className="tb-stats">
      <div
        className="health"
        role="meter"
        aria-label="Health"
        aria-valuemin={0}
        aria-valuemax={maxHealth}
        aria-valuenow={run.health}
        title={`Health: ${run.health} of ${maxHealth}`}
      >
        <Icon name="heart" size={22} className="heart" />
        <span className="health-bar" aria-hidden="true">
          <span style={{ width: `${(run.health / maxHealth) * 100}%` }} />
        </span>
        <span className="health-num">{run.health}</span>
      </div>
      <div className="gold" title="Gold">
        <Gold amount={run.gold} size={24} />
      </div>
      {run.caravan && (
        <span
          className="tb-cart"
          role="img"
          aria-label={`Caravan cart, bound for the shop on floor ${run.map.nodes[run.caravan.shop]?.floor ?? ''}`}
          title={`Caravan cart: bound for the shop on floor ${run.map.nodes[run.caravan.shop]?.floor ?? ''}`}
        >
          <svg width="30" height="22" viewBox="-15 -12 30 22" aria-hidden="true">
            <rect
              x={-12}
              y={-9}
              width={24}
              height={11}
              rx={2}
              fill="#c9964a"
              stroke="#2a1d10"
              strokeWidth={2}
            />
            <circle cx={-6} cy={5} r={4} fill="#c9964a" stroke="#2a1d10" strokeWidth={2} />
            <circle cx={6} cy={5} r={4} fill="#c9964a" stroke="#2a1d10" strokeWidth={2} />
          </svg>
        </span>
      )}
      <div className="tb-team" title="Units allowed on the board">
        <Icon name="banner" size={20} /> Team {teamSize(ctx, run)}
      </div>
    </div>
  );
}

/** Warband (map only), Library (not in battle) and Recipes; W, L and R open the same panels. */
export function PanelButtons() {
  const { run, setOverlay, overlay } = useGame();
  if (!run) return null;
  return (
    <>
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
    </>
  );
}
