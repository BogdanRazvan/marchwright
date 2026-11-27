import { useGame } from '../store';
import { RarityTag, UnitCard, UnitPortrait } from './info';
import { Modal } from './Modal';

/** Blocking choice shown whenever mergeCount identical units are ready to evolve. */
export function EvolutionModal() {
  const { ctx, run, dispatch } = useGame();
  const ev = run?.evolution;
  if (!run || !ev) return null;
  const from = ctx.content.db.units[ev.from];
  const to = ctx.content.db.units[ev.options[0] ?? ''];
  return (
    <Modal title="Evolution" className="evolution">
      <div className="evo-from">
        <div className="evo-copies">
          {ev.uids.map((uid, i) => (
            <span key={uid} className="evo-copy" style={{ '--i': i } as React.CSSProperties}>
              <UnitPortrait def={ev.from} size={96} />
            </span>
          ))}
        </div>
        <p className="evo-text">
          {ev.uids.length} {from?.name} are ready to become one {to && <RarityTag level={to.rarity} />} unit.
          Choose its path; it keeps their items and bonuses.
        </p>
      </div>
      <div className="offers evo-options">
        {ev.options.map((id, i) => (
          <UnitCard
            key={id}
            def={id}
            index={i}
            onClick={() => dispatch({ type: 'chooseEvolution', index: i })}
          />
        ))}
      </div>
    </Modal>
  );
}
