import { useState } from 'react';
import {
  duelSide,
  eventChoiceBlocked,
  eventChoices,
  pickable,
  pickBlocked,
  type EventChoice,
  type PlaceRoll,
  type RunState,
  type UnitUid,
} from '../../core';
import { Icon } from '../components/Icon';
import { UnitPortrait } from '../components/info';
import { WarbandNotes } from '../components/WarbandNotes';
import { stars } from '../format';
import { useGame } from '../store';
import '../places.css';

/**
 * An event, or a place built on one (spec 0059 steps 3 and 4): a quest board, a prisoner, a band on the
 * road, a bounty notice, a caravan or a watchtower.
 * A place shows what it rolled; a choice made with one of your units asks which one first.
 */
export function EventScreen() {
  const { ctx, run, dispatch } = useGame();
  const [picking, setPicking] = useState<number | null>(null);
  if (!run || run.phase.kind !== 'event') return null;
  const ph = run.phase;
  const ev = ctx.content.db.events[ph.event];
  if (!ev) return null;
  const choices = eventChoices(ctx, run, ph);
  const chosen = ph.chosen !== null ? choices[ph.chosen] : undefined;
  const pickFor = picking !== null && ph.chosen === null ? choices[picking] : undefined;
  return (
    <div className="screen center event-screen">
      <div className="event-card">
        <h1>{ev.title}</h1>
        <div className="event-rule" aria-hidden="true" />
        <p className="event-text">{ph.rolled?.kind === 'band' ? bandText(ph.rolled) : ev.text}</p>
        {ph.rolled && <PlaceRolled rolled={ph.rolled} run={run} />}
        {chosen ? (
          <>
            <p className="event-result">
              {ph.fought === 'lost' ? (chosen.lostResult ?? chosen.result) : chosen.result}
            </p>
            <button className="btn primary" onClick={() => dispatch({ type: 'leaveNode' })}>
              Continue
            </button>
          </>
        ) : pickFor && picking !== null ? (
          <UnitPick
            run={run}
            choice={pickFor}
            onPick={(uids) => {
              setPicking(null);
              dispatch(
                uids.length > 1
                  ? { type: 'eventChoose', index: picking, uids }
                  : {
                      type: 'eventChoose',
                      index: picking,
                      ...(uids[0] !== undefined ? { uid: uids[0] } : {}),
                    },
              );
            }}
            onCancel={() => setPicking(null)}
          />
        ) : (
          <div className="choices">
            {choices.map((c, i) => {
              const why = eventChoiceBlocked(ctx, run, c);
              return (
                <button
                  key={i}
                  className="btn choice"
                  disabled={why !== null}
                  onClick={() => (c.pick ? setPicking(i) : dispatch({ type: 'eventChoose', index: i }))}
                >
                  <span className="choice-mark" aria-hidden="true" />
                  <span className="choice-label">
                    {c.label}
                    {c.risk && (
                      <span className="choice-risk">
                        <Icon name="wound" size={18} />
                        {c.risk}
                      </span>
                    )}
                  </span>
                  {why && <span className="choice-why">{why}</span>}
                </button>
              );
            })}
            {choices.every((c) => eventChoiceBlocked(ctx, run, c) !== null) && (
              <button className="btn" onClick={() => dispatch({ type: 'leaveNode' })}>
                Walk away
              </button>
            )}
          </div>
        )}
        <WarbandNotes />
      </div>
    </div>
  );

  function bandText(r: Extract<PlaceRoll, { kind: 'band' }>): string {
    const band = ctx.content.db.bands[r.band];
    return band ? `${band.name}. ${band.text}` : (ev?.text ?? '');
  }
}

/** What the place rolled: the quests' state, the caged unit, or the band with its champion marked. */
function PlaceRolled({ rolled, run }: { rolled: PlaceRoll; run: RunState }) {
  const { ctx } = useGame();
  const db = ctx.content.db;
  if (rolled.kind === 'quests')
    return rolled.quests.length === 0 ? (
      <p className="place-note">
        {run.away ? 'Your unit is still away. Only one quest at a time.' : 'No errands are posted today.'}
      </p>
    ) : null;
  if (rolled.kind === 'prisoner') {
    const d = db.units[rolled.unit];
    const guards = db.traits[rolled.guards]?.name ?? rolled.guards;
    return (
      <div className="place-row">
        <figure className="place-unit">
          <UnitPortrait def={rolled.unit} size={88} />
          <figcaption>
            <b>{d?.name}</b>
            <span>
              {stars(d?.stars ?? 1)} {ctx.config.units.rarities[(d?.rarity ?? 1) - 1]}
            </span>
          </figcaption>
        </figure>
        <p className="place-note">
          Caged, and not for hire on this road. Guarded by <b>{guards}</b>.
        </p>
      </div>
    );
  }
  if (rolled.kind === 'contract' || rolled.kind === 'cart') {
    if (rolled.kind === 'contract' && rolled.target === null)
      return (
        <p className="place-note">
          {run.bounty
            ? 'You already hold a bounty. Only one at a time.'
            : 'The notice is torn and unreadable.'}
        </p>
      );
    if (rolled.kind === 'cart' && rolled.shop === null)
      return (
        <p className="place-note">
          {run.caravan ? 'You already drive a cart. Only one at a time.' : 'The carters have moved on.'}
        </p>
      );
    return null;
  }
  if (rolled.kind === 'tower') return null;
  // A hoard (spec 0060): show the unit it holds; gold and items are in the choices.
  if (rolled.kind === 'hoard')
    return rolled.unit ? (
      <div className="place-row">
        <figure className="place-unit">
          <UnitPortrait def={rolled.unit} size={72} animate={false} />
          <figcaption>
            <b>{db.units[rolled.unit]?.name}</b>
          </figcaption>
        </figure>
      </div>
    ) : null;
  const band = db.bands[rolled.band];
  const deal = band?.deal === 'trade' ? 'Offers in trade' : 'Would join you';
  // The band's side of a team duel (spec 0087): the champion and the members who fight beside it.
  const side = duelSide(ctx, rolled);
  const seconds = side.length > 1 ? new Set(side.slice(1)) : new Set<number>();
  return (
    <div className="place-row">
      {rolled.members.map((m, i) => (
        <figure
          key={i}
          className={`place-unit ${i === rolled.champion ? 'champion' : seconds.has(i) ? 'duelist' : ''}`}
        >
          <UnitPortrait def={m.def} size={72} animate={false} />
          <figcaption>
            <b>{db.units[m.def]?.name}</b>
            <span>
              {stars(db.units[m.def]?.stars ?? 1)}
              {i === rolled.champion ? ' Champion' : seconds.has(i) ? ' Duels' : ''}
            </span>
          </figcaption>
        </figure>
      ))}
      <figure className="place-unit offer">
        <UnitPortrait def={rolled.offer} size={72} animate={false} />
        <figcaption>
          <b>{db.units[rolled.offer]?.name}</b>
          <span>{deal}</span>
        </figcaption>
      </figure>
    </div>
  );
}

/**
 * Pick the unit a choice is made with, or the units for a band's team duel (spec 0087): click to choose
 * them, then fight. Units that can't be picked show why.
 */
function UnitPick({
  run,
  choice,
  onPick,
  onCancel,
}: {
  run: RunState;
  choice: EventChoice;
  onPick: (uids: UnitUid[]) => void;
  onCancel: () => void;
}) {
  const { ctx } = useGame();
  const count = choice.count ?? 1;
  const [chosen, setChosen] = useState<UnitUid[]>([]);
  const ok = new Set(pickable(ctx, run, choice).map((u) => u.uid));
  const toggle = (uid: UnitUid): void => {
    if (count === 1) return onPick([uid]);
    setChosen((c) => (c.includes(uid) ? c.filter((x) => x !== uid) : c.length < count ? [...c, uid] : c));
  };
  return (
    <div className="choices">
      <p className="place-note">
        <b>{choice.label}</b>.{' '}
        {count > 1 ? `Which ${count}? ${chosen.length} of ${count} chosen.` : 'Which unit?'}
      </p>
      {choice.risk && (
        <p className="place-note choice-risk">
          <Icon name="wound" size={18} />
          {choice.risk}
        </p>
      )}
      <div className="place-pick">
        {run.units.map((u) => {
          const d = ctx.content.db.units[u.def];
          const why = ok.has(u.uid) ? null : pickBlocked(ctx, run, choice, u.uid);
          const on = chosen.includes(u.uid);
          return (
            <button
              key={u.uid}
              type="button"
              className={`btn place-pick-unit ${on ? 'on' : ''}`}
              disabled={why !== null || (count > 1 && !on && chosen.length >= count)}
              aria-pressed={count > 1 ? on : undefined}
              title={why ?? undefined}
              onClick={() => toggle(u.uid)}
            >
              <span className="pick-portrait">
                <UnitPortrait def={u.def} size={64} animate={false} />
                {/* A red cross: this unit is wounded, or would be if the duel is lost. */}
                {(u.wounded !== undefined || (on && choice.risk)) && (
                  <span
                    className="wound-badge"
                    title={u.wounded !== undefined ? 'Wounded' : (choice.risk ?? '')}
                  >
                    <Icon name="wound" size={16} />
                  </span>
                )}
              </span>
              <span>
                {d?.name} {stars(d?.stars ?? 1)}
                {u.wounded !== undefined ? ' (wounded)' : ''}
              </span>
              <span className="dim small">{u.slot.kind === 'board' ? 'Board' : 'Bench'}</span>
            </button>
          );
        })}
      </div>
      <div className="place-pick-acts">
        <button className="btn" onClick={onCancel}>
          Back
        </button>
        {count > 1 && (
          <button className="btn primary" disabled={chosen.length !== count} onClick={() => onPick(chosen)}>
            Fight the duel
          </button>
        )}
      </div>
    </div>
  );
}
