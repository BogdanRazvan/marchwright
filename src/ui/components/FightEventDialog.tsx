/**
 * Fight events (spec 0095): the "!" dialog a fight opens with, and the chip that names the event on the
 * prepare and battle screens.
 */
import { useState } from 'react';
import type { GameCtx } from '../../core/context';
import type { FightEvent } from '../../core/run/fightEvents';
import { FIGHT_EVENT_TEXT } from '../../content/fightEvents';
import { useGame } from '../store';
import { Gold } from './Icon';
import { UnitPortrait } from './info';

/** What the event does, in numbers from config. */
export function fightEventEffect(ctx: GameCtx, ev: FightEvent): string {
  const c = ctx.config.fightEvents;
  switch (ev.kind) {
    case 'storm':
      return `Every ${c.storm.everySec} seconds a bolt hits one random unit, yours or theirs, for ${c.storm.hitPct}% of its health.`;
    case 'wind':
      return `Everyone moves ${c.wind.movePct}% slower.`;
    case 'rain':
      return `Ranged attacks deal ${c.rain.rangedPct}% less damage.`;
    case 'traveler':
      return ev.side === 'player'
        ? 'He fights for you without taking a slot. Win and he joins your warband for good, if your bench has room.'
        : ev.side === 'enemy'
          ? `He fights for the enemy. Win anyway for +${c.travelerBounty} gold.`
          : `Hire him and he fights for you, without taking a slot. Win and he joins your warband for good, if your bench has room. Send him off and he joins the enemy: win anyway for +${c.travelerBounty} gold.`;
  }
}

/** A small glyph for each kind, in ink. */
export function FightEventGlyph({ kind, size = 18 }: { kind: FightEvent['kind']; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (kind) {
    case 'storm':
      return (
        <svg {...common}>
          <path d="M13 2 5 13h6l-2 9 9-12h-6l2-8z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'wind':
      return (
        <svg {...common}>
          <path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8" />
        </svg>
      );
    case 'rain':
      return (
        <svg {...common}>
          <path d="M7 4l-2 5M13 4l-2 5M19 4l-2 5M9 13l-2 5M15 13l-2 5" />
        </svg>
      );
    case 'traveler':
      return (
        <svg {...common}>
          <path d="M4 11h16M7 11l2-6h6l2 6M8 15a4 4 0 0 0 8 0" />
        </svg>
      );
  }
}

/** The chip naming the fight's event, with what it does on hover and focus. */
export function FightEventChip({ ev }: { ev: FightEvent }) {
  const ctx = useGame((g) => g.ctx);
  const text = FIGHT_EVENT_TEXT[ev.kind];
  const side =
    ev.kind === 'traveler'
      ? ev.side === 'player'
        ? ': fights for you'
        : ev.side === 'enemy'
          ? ': with the enemy'
          : ''
      : '';
  return (
    <span className={`fe-chip ${ev.kind}`} title={fightEventEffect(ctx, ev)} tabIndex={0}>
      <FightEventGlyph kind={ev.kind} size={15} />
      {ev.kind === 'traveler' ? 'Traveler' : text.title}
      {side}
    </span>
  );
}

/** Weather dialogs already read, by place: each opens once. */
const read = new Set<string>();

/**
 * The "!" dialog: opens when the prepare screen does. A traveler waits for your answer (Fight stays
 * locked); weather is read and closed.
 */
export function FightEventDialog() {
  const { ctx, run, dispatch } = useGame();
  const [, bump] = useState(0);
  if (!run || run.phase.kind !== 'prepare') return null;
  const ev = run.phase.fightEvent;
  if (!ev) return null;
  const key = `${run.seed}:${run.phase.node}:${run.phase.attempt}`;
  const asking = ev.kind === 'traveler' && ev.side === 'ask';
  if (!asking && (ev.kind === 'traveler' || read.has(key))) return null;
  const text = FIGHT_EVENT_TEXT[ev.kind];
  const close = () => {
    read.add(key);
    bump((n) => n + 1);
  };
  const def = ev.kind === 'traveler' ? ctx.content.db.units[ev.unit] : undefined;
  const short = ev.kind === 'traveler' ? ev.price - run.gold : 0;
  return (
    <div className="modal-backdrop fe-backdrop">
      <div
        className="modal plate ornate fe-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fe-title"
        aria-describedby="fe-story"
      >
        <div className="fe-seal" aria-hidden="true">
          !
        </div>
        <div className="fe-kind">
          <FightEventGlyph kind={ev.kind} size={16} /> A fight event
        </div>
        <h2 id="fe-title" className="modal-title fe-title">
          {text.title}
        </h2>
        <p id="fe-story" className="fe-story">
          {text.story}
        </p>
        {ev.kind === 'traveler' && def && (
          <div className="fe-traveler">
            <span className="fe-portrait">
              <UnitPortrait def={ev.unit} size={64} />
            </span>
            <span className="fe-who">
              <b>{def.name}</b>
              <span>Fights beside whoever pays him</span>
            </span>
          </div>
        )}
        <p className="fe-effect">{fightEventEffect(ctx, ev)}</p>
        <div className="fe-actions">
          {ev.kind === 'traveler' ? (
            <>
              <button
                className="btn"
                autoFocus
                onClick={() => dispatch({ type: 'travelerChoose', hire: false })}
              >
                Send him off
              </button>
              <button
                className="btn primary"
                disabled={short > 0}
                onClick={() => dispatch({ type: 'travelerChoose', hire: true })}
              >
                Hire him <Gold amount={ev.price} size={15} />
              </button>
            </>
          ) : (
            <button className="btn primary" autoFocus onClick={close}>
              To the fight
            </button>
          )}
        </div>
        {short > 0 && <p className="fe-short">You need {short} more gold to hire him.</p>}
      </div>
    </div>
  );
}
