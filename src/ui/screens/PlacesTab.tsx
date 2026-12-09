/**
 * The testing area's places tab (spec 0089): every kind of place on the map, each one click from being
 * tried. The bot plays a run up to a place of that kind, with the warband, gold and items it would have
 * there, and the run walks straight in. A practice run is never saved and never enters the run history.
 */
import { useState } from 'react';
import { applyAction, choices, type BranchFlavour, type NodeType } from '../../core';
import { MINIGAMES } from '../../core/minigames';
import type { MinigameKind } from '../../core/run/types';
import {
  atSiegeFight,
  onlyEventLeft,
  onlyGameLeft,
  practiceCtx,
  runBefore,
  runToFork,
} from '../../tools/practice';
import { SIEGE_STAGES } from '../../core';
import { LEGEND_ORDER, nodeLabel, scoutLine, SIEGE_FIGHTS } from '../format';
import { useGame } from '../store';
import { PaperPlace } from './MapScreen';
import { GAMES } from './MinigameScreen';

export function PlacesTab({ seedText, onSeed }: { seedText: string; onSeed: (s: string) => void }) {
  const { ctx, startPractice } = useGame();
  const [busy, setBusy] = useState<string | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  // The game place opens a picker first: one of its games, or any.
  const [picking, setPicking] = useState(false);
  // The siege opens a picker too (spec 0104): start at the wall, the courtyard or the keep.
  const [pickingSiege, setPickingSiege] = useState(false);
  // The event place opens a picker too (spec 0109): any event, or one by name.
  const [pickingEvent, setPickingEvent] = useState(false);

  const tryPlace = (type: NodeType, game?: MinigameKind, siegeFight: 0 | 1 | 2 = 0, event?: string): void => {
    setPicking(false);
    setPickingSiege(false);
    setPickingEvent(false);
    setBusy(type);
    setMissing(null);
    // Let the button show it is working before the bot plays (a few hundred ms at most).
    setTimeout(() => {
      const seed = seedText.trim() === '' ? Math.floor(Math.random() * 2 ** 31) : Number(seedText) || 1;
      const found = runBefore(ctx, type, seed);
      setBusy(null);
      const run =
        found && game ? onlyGameLeft(found, game) : found && event ? onlyEventLeft(ctx, found, event) : found;
      if (!run) {
        setMissing(type);
        return;
      }
      // Straight in (a chest always legendary here): the place is among the next picks; a toll it cannot pay leaves it on the map, lit.
      const node = choices(run).find((id) => run.map.nodes[id]?.type === type);
      const r =
        node !== undefined ? applyAction(practiceCtx(ctx, type), run, { type: 'chooseNode', node }) : null;
      startPractice(r?.ok ? atSiegeFight(r.state, siegeFight) : run, node);
    }, 30);
  };

  // Side paths (spec 0060): the bot marches to the fork where one leaves the road and stops there, so
  // you choose to take it and play it through.
  const flavours = Object.values(ctx.content.db.acts[0]?.map.lanes.flavours ?? {});
  const tryBranch = (flavour: BranchFlavour): void => {
    const key = `branch-${flavour}`;
    setPicking(false);
    setBusy(key);
    setMissing(null);
    setTimeout(() => {
      const seed = seedText.trim() === '' ? Math.floor(Math.random() * 2 ** 31) : Number(seedText) || 1;
      const run = runToFork(ctx, flavour, seed);
      setBusy(null);
      if (!run) {
        setMissing(key);
        return;
      }
      startPractice(run);
    }, 30);
  };

  return (
    <div className="ta-places">
      <p className="dim ta-places-note">
        Pick a kind of place to try it. The bot plays a run up to one, so your warband, gold and items suit
        its depth, then you walk in. Practice runs are not saved and stay out of the run history.
      </p>
      <label className="ta-field ta-places-seed">
        <span>Seed</span>
        <input
          value={seedText}
          placeholder="random"
          onChange={(e) => onSeed(e.target.value.replace(/[^0-9]/g, ''))}
        />
      </label>
      <div className="ta-places-grid">
        {LEGEND_ORDER.map((type) => (
          <button
            key={type}
            className="ta-place plate"
            disabled={busy !== null}
            aria-expanded={
              type === 'minigame'
                ? picking
                : type === 'siege'
                  ? pickingSiege
                  : type === 'event'
                    ? pickingEvent
                    : undefined
            }
            onClick={() =>
              type === 'minigame'
                ? (setPicking(!picking), setPickingSiege(false), setPickingEvent(false))
                : type === 'siege'
                  ? (setPickingSiege(!pickingSiege), setPicking(false), setPickingEvent(false))
                  : type === 'event'
                    ? (setPickingEvent(!pickingEvent), setPicking(false), setPickingSiege(false))
                    : tryPlace(type as NodeType)
            }
          >
            <svg width={64} height={64} viewBox="-34 -34 68 68" aria-hidden="true">
              <PaperPlace id={`ta-${type}`} type={type} r={28} raised still />
            </svg>
            <span className="ta-place-text">
              <b>{nodeLabel[type] ?? type}</b>
              <span className="dim small">{scoutLine(type, ctx.config)}</span>
              {busy === type && <span className="small">Marching there…</span>}
              {missing === type && (
                <span className="small ta-place-miss">No run reached one. Try another seed.</span>
              )}
            </span>
          </button>
        ))}
      </div>
      {picking && (
        <div className="ta-games plate" role="group" aria-label="Pick a game">
          <b>Which game?</b>
          <div className="ta-games-list">
            <button className="btn" onClick={() => tryPlace('minigame')}>
              Any game
            </button>
            {MINIGAMES.map((g) => (
              <button key={g} className="btn" title={GAMES[g].rules} onClick={() => tryPlace('minigame', g)}>
                {GAMES[g].title.replace(/^The /, '')}
              </button>
            ))}
          </div>
        </div>
      )}
      {pickingEvent && (
        <div className="ta-games plate" role="group" aria-label="Pick an event">
          <b>Which event?</b>
          <div className="ta-games-list">
            <button className="btn" onClick={() => tryPlace('event')}>
              Any event
            </button>
            {[...(ctx.content.db.acts[0]?.eventPool ?? [])]
              .sort((a, b) =>
                (ctx.content.db.events[a]?.title ?? a).localeCompare(ctx.content.db.events[b]?.title ?? b),
              )
              .map((id) => (
                <button key={id} className="btn" onClick={() => tryPlace('event', undefined, 0, id)}>
                  {(ctx.content.db.events[id]?.title ?? id).replace(/^The /, '')}
                </button>
              ))}
          </div>
        </div>
      )}
      {pickingSiege && (
        <div className="ta-games plate" role="group" aria-label="Pick a siege fight">
          <b>Start at which fight?</b>
          <div className="ta-games-list">
            {SIEGE_STAGES.map((stage, i) => (
              <button
                key={stage}
                className="btn"
                title={SIEGE_FIGHTS[stage].line}
                onClick={() => tryPlace('siege', undefined, i as 0 | 1 | 2)}
              >
                {SIEGE_FIGHTS[stage].name.replace(/^The /, '')}
              </button>
            ))}
          </div>
        </div>
      )}
      <h3 className="ta-places-head">Side paths</h3>
      <p className="dim small ta-places-note">
        Each one leaves you at the fork where it splits from the road. Take it and play it to its end.
      </p>
      <div className="ta-places-grid">
        {flavours.map((f) => {
          const key = `branch-${f.id}`;
          const icon = f.id === 'risky' ? 'hoard' : (f.signature[0] ?? 'event');
          return (
            <button
              key={key}
              className="ta-place plate"
              disabled={busy !== null}
              onClick={() => tryBranch(f.id)}
            >
              <svg width={64} height={64} viewBox="-34 -34 68 68" aria-hidden="true">
                <PaperPlace id={`ta-${key}`} type={icon} r={28} raised still />
              </svg>
              <span className="ta-place-text">
                <b>{f.name}</b>
                <span className="dim small">A side path: {f.blurb}.</span>
                {busy === key && <span className="small">Marching to the fork…</span>}
                {missing === key && (
                  <span className="small ta-place-miss">No run reached one. Try another seed.</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
