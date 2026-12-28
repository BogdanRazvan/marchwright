import { useEffect, useRef } from 'react';
import {
  battleBonus,
  BOARD_W,
  boardTraits,
  PLAYER_ROWS,
  reachableTraits,
  teamSize,
  type OwnedUnit,
} from '../../core';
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
  const reachable = reachableTraits(ctx, run);
  const max = teamSize(ctx, run);
  const { benchSize } = ctx.config.run;
  // On the map the Warband key opens the full board instead.
  const hint = run.phase.kind === 'map' ? '' : ` (${keyLabel(keys.warband)})`;

  /** One square of the board or the bench: its unit, with its stars and items, the full card on hover. */
  const cell = (key: string, side: 'player' | 'bench', u: OwnedUnit | undefined) => {
    const n = u ? (ctx.content.db.units[u.def]?.stars ?? 1) : 1;
    return (
      <div key={key} className={`army-cell ${side}`}>
        {u && (
          <Tip
            content={
              <UnitTooltip
                def={u.def}
                god={u.god}
                items={u.items}
                bonus={u.bonus}
                fights={battleBonus(ctx, run, u)}
                traits={traits}
              />
            }
          >
            <UnitPortrait def={u.def} size={58} animate={false} />
            {n > 1 && <span className="army-cell-stars">{stars(n)}</span>}
            <CarriedItems items={u.items} size={20} />
          </Tip>
        )}
      </div>
    );
  };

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
              <TraitChips traits={traits} label="Your synergies" side="player" reachable={reachable} named />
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
            {/* Your half as it stands in a fight: the front row on top. */}
            <div className="army-grid">
              {PLAYER_ROWS.flatMap((y) =>
                Array.from({ length: BOARD_W }, (_, x) =>
                  cell(
                    `${x},${y}`,
                    'player',
                    board.find((u) => u.slot.kind === 'board' && u.slot.x === x && u.slot.y === y),
                  ),
                ),
              )}
            </div>
            <div className="panel-title">
              On the bench · {bench.length} of {benchSize}
            </div>
            <div className="army-grid">
              {Array.from({ length: benchSize }, (_, i) =>
                cell(
                  `b${i}`,
                  'bench',
                  bench.find((u) => u.slot.kind === 'bench' && u.slot.index === i),
                ),
              )}
            </div>
            <WarbandNotes />
          </div>
        </section>
      )}
    </div>
  );
}
