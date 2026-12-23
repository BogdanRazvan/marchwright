import { useEffect, useRef } from 'react';
import { boardTraits, teamSize, type OwnedUnit } from '../../core';
import { stars } from '../format';
import { keyLabel, useKeys } from '../keys';
import { useGame } from '../store';
import { Icon } from './Icon';
import { CarriedItems, TraitChips, UnitPortrait, UnitTooltip } from './info';
import { Tip } from './Tip';
import { WarbandNotes } from './WarbandNotes';

/**
 * Your army and its synergies, dropped down from the team count in the run's status, so they can be read
 * from the map and inside every place (an inn, an event, a treasure). Read only: the map's Warband panel
 * and the board before a fight are where units move. The synergies are the fight's own chips.
 */
export function ArmyMenu() {
  const { ctx, run, overlay, setOverlay } = useGame();
  const keys = useKeys();
  const root = useRef<HTMLDivElement>(null);
  const open = overlay === 'army';
  // A click anywhere else puts it away; so does leaving the screen it was opened on.
  useEffect(() => {
    if (!open) return;
    const close = (): void => {
      if (useGame.getState().overlay === 'army') useGame.getState().setOverlay(null);
    };
    const onDown = (e: PointerEvent): void => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);
  useEffect(
    () => () => {
      if (useGame.getState().overlay === 'army') useGame.getState().setOverlay(null);
    },
    [],
  );
  if (!run) return null;
  const board = run.units.filter((u) => u.slot.kind === 'board');
  const bench = run.units.filter((u) => u.slot.kind === 'bench');
  const traits = boardTraits(ctx, run);
  const max = teamSize(ctx, run);
  // On the map the Warband key opens the full board instead.
  const hint = run.phase.kind === 'map' ? '' : ` (${keyLabel(keys.warband)})`;

  const list = (units: readonly OwnedUnit[]) => (
    <ul className="army-units">
      {units.map((u) => {
        const def = ctx.content.db.units[u.def];
        return (
          <li key={u.uid}>
            <Tip content={<UnitTooltip def={u.def} items={u.items} bonus={u.bonus} traits={traits} />}>
              <span className="army-unit">
                <UnitPortrait def={u.def} size={48} animate={false} />
                <span className="army-unit-text">
                  <b>{def?.name ?? u.def}</b>
                  <span className="army-unit-sub">
                    {stars(def?.stars ?? 1)}
                    <CarriedItems items={u.items} />
                  </span>
                </span>
              </span>
            </Tip>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="army-menu" ref={root}>
      <button
        type="button"
        className="tb-team army-toggle"
        aria-expanded={open}
        title={`Your army and synergies${hint}. ${board.length} on the board, ${max} allowed`}
        onClick={() => setOverlay(open ? null : 'army')}
      >
        <Icon name="banner" size={20} /> Team {board.length}/{max}
        <span className="army-caret" aria-hidden="true" />
      </button>
      {open && (
        <section className="army-drop plate" aria-label="Your army and synergies">
          <div className="army-traits">
            {traits.length > 0 ? (
              <TraitChips traits={traits} label="Your synergies" side="player" named />
            ) : (
              <>
                <div className="panel-title">Synergies</div>
                <p className="army-none">None yet. Units on the board that share a trait make one.</p>
              </>
            )}
          </div>
          <div className="army-lists">
            <div className="panel-title">
              On the board · {board.length} of {max}
            </div>
            {board.length > 0 ? list(board) : <p className="army-none">Nobody yet.</p>}
            {bench.length > 0 && (
              <>
                <div className="panel-title">On the bench · {bench.length}</div>
                {list(bench)}
              </>
            )}
            <WarbandNotes />
          </div>
        </section>
      )}
    </div>
  );
}
