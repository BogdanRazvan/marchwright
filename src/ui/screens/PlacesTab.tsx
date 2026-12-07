/**
 * The testing area's places tab (spec 0089): every kind of place on the map, each one click from being
 * tried. The bot plays a run up to a place of that kind, with the warband, gold and items it would have
 * there, and the run walks straight in. A practice run is never saved and never enters the run history.
 */
import { useState } from 'react';
import { applyAction, choices, type NodeType } from '../../core';
import { runBefore } from '../../tools/practice';
import { LEGEND_ORDER, nodeLabel, scoutLine } from '../format';
import { useGame } from '../store';
import { PaperPlace } from './MapScreen';

export function PlacesTab({ seedText, onSeed }: { seedText: string; onSeed: (s: string) => void }) {
  const { ctx, startPractice } = useGame();
  const [busy, setBusy] = useState<string | null>(null);
  const [missing, setMissing] = useState<string | null>(null);

  const tryPlace = (type: NodeType): void => {
    setBusy(type);
    setMissing(null);
    // Let the button show it is working before the bot plays (a few hundred ms at most).
    setTimeout(() => {
      const seed = seedText.trim() === '' ? Math.floor(Math.random() * 2 ** 31) : Number(seedText) || 1;
      const run = runBefore(ctx, type, seed);
      setBusy(null);
      if (!run) {
        setMissing(type);
        return;
      }
      // Straight in: the place is among the next picks; a toll it cannot pay leaves it on the map, lit.
      const node = choices(run).find((id) => run.map.nodes[id]?.type === type);
      const r = node !== undefined ? applyAction(ctx, run, { type: 'chooseNode', node }) : null;
      startPractice(r?.ok ? r.state : run);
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
            onClick={() => tryPlace(type as NodeType)}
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
    </div>
  );
}
