import { activeFloor, trialText, currentAct, warlordText } from '../../core';
import { omenGood, omenText } from '../omens';
import { formatMods } from '../format';
import { dayName } from '../dailyScores';
import { useGame } from '../store';
import { WarlordBanner } from './WarlordBanner';
import { ArmyMenu } from './ArmyMenu';
import { Gold, Icon } from './Icon';
import { TraitTooltip } from './info';
import { Tip } from './Tip';
import { assetUrl } from '../../assets/manifest';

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
      <WarlordTag />
      <TrialTag />
      <span className="tb-seed">{run.daily ? `Daily ${dayName(run.daily)}` : `Seed ${run.seed}`}</span>
    </div>
  );
}

/** The run's status and panels in the map's margins (spec 0062), on the map and over a place's dialog. */
export function MapMargin() {
  const { run } = useGame();
  if (!run) return null;
  return (
    <div className="map-margin">
      <div className="map-margin-run">
        <ActFloor />
        <RunStats />
      </div>
      <nav className="map-margin-tabs" aria-label="Run">
        <PanelButtons />
        <WarlordTag />
        <TrialTag />
        <span className="tb-seed">{run.daily ? `Daily ${dayName(run.daily)}` : `Seed ${run.seed}`}</span>
      </nav>
    </div>
  );
}

/** Who leads the run (spec 0163), the boon and the price on hover. */
function WarlordTag() {
  const { ctx, run } = useGame();
  const w = ctx.warlord;
  if (!run || !w) return null;
  const { boon, price } = warlordText(ctx, w.id, run.trial);
  return (
    <span className="tb-seed tb-warlord" tabIndex={0} title={`${boon}\n${price}`}>
      <WarlordBanner id={w.id} size={24} small /> {w.name.replace(/^The /, '')}
    </span>
  );
}

/** The run's trial (spec 0162), its twists on hover. Trial 0 is the normal game. */
function TrialTag() {
  const { ctx, run } = useGame();
  // A daily is always the normal game (spec 0164).
  if (!run || run.daily !== undefined) return null;
  const n = run.trial ?? 0;
  const twists = ctx.config.trials.slice(0, n).map((a, i) => `${i + 1}. ${a.name}: ${trialText(ctx, i + 1)}`);
  return (
    <span
      className="tb-seed tb-trial"
      tabIndex={0}
      title={n === 0 ? 'The normal game, with no twists' : twists.join('\n')}
    >
      Trial {n}
    </span>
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

/** Health, gold and the team, which drops down your army and synergies. */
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
      <ArmyMenu />
      <RunFactions />
      {run.blessings && run.blessings.length > 0 && (
        <div
          className="tb-blessing"
          title={run.blessings
            .map(
              (b) =>
                `${b.trait ? `${ctx.content.db.traits[b.trait]?.name ?? b.trait}: ` : b.uid !== undefined ? `${ctx.content.db.units[run.units.find((u) => u.uid === b.uid)?.def ?? '']?.name ?? 'One unit'}: ` : ''}${formatMods(b.stats).join(', ')}: ${b.fights} ${b.fights === 1 ? 'fight' : 'fights'} left`,
            )
            .join('\n')}
        >
          {/* Spec 0108: board buffs last a few fights; the soonest to wear off sets the count. */}
          Blessed · {Math.min(...run.blessings.map((b) => b.fights))}{' '}
          {Math.min(...run.blessings.map((b) => b.fights)) === 1 ? 'fight' : 'fights'} left
        </div>
      )}
      {run.omens && run.omens.length > 0 && (
        <div
          className={`tb-omens ${run.omens.every(omenGood) ? '' : 'bad'}`}
          title={run.omens.map((o) => omenText(ctx, o)).join('\n')}
          aria-label={`Omens: ${run.omens.map((o) => omenText(ctx, o)).join('. ')}`}
        >
          {/* Spec 0109: what events left waiting on the road ahead. */}
          {run.omens.every(omenGood) ? '+' : '!'} {run.omens.length}{' '}
          {run.omens.length === 1 ? 'omen' : 'omens'}
        </div>
      )}
    </div>
  );
}

/** The factions this run plays with (spec 0032): their marks, the names on hover. */
export function RunFactions() {
  const { ctx, run } = useGame();
  if (!run) return null;
  const nameOf = (id: string): string => ctx.content.db.traits[id]?.name ?? id;
  const names = run.pool.factions.map(nameOf);
  const gods = run.gods ?? [];
  return (
    <div
      className="tb-factions"
      title={`This run's factions: ${names.join(', ')}. Only their units join you.`}
      aria-label={`This run's factions: ${names.join(', ')}`}
    >
      {run.pool.factions.map((f) => (
        <img key={f} src={assetUrl('trait', f)} width={22} height={22} alt="" draggable={false} />
      ))}
      {/* The two gods that can appear in it (spec 0173), after a rule. */}
      {gods.length > 0 && <i className="tb-rule" aria-hidden="true" />}
      {gods.map((g) => (
        <Tip key={g} content={<TraitTooltip id={g} count={0} />}>
          <img src={assetUrl('trait', g)} width={22} height={22} alt={nameOf(g)} draggable={false} />
        </Tip>
      ))}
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
          <Icon name="banner" size={18} /> Warband
        </button>
      )}
      {run.phase.kind !== 'battle' && (
        <button
          className={`btn ${overlay === 'library' ? 'active' : ''}`}
          onClick={() => setOverlay(overlay === 'library' ? null : 'library')}
        >
          <Icon name="swords" size={18} /> Library
        </button>
      )}
      <button
        className={`btn ${overlay === 'recipes' ? 'active' : ''}`}
        onClick={() => setOverlay(overlay === 'recipes' ? null : 'recipes')}
      >
        <Icon name="book" size={18} /> Recipes
      </button>
    </>
  );
}
