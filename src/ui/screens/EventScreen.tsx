import { useState, type ReactNode } from 'react';
import {
  choiceHidden,
  duelSide,
  eventChoiceBlocked,
  eventChoices,
  pickable,
  pickBlocked,
  type EventChoice,
  type EventPhase,
  type ItemId,
  type PlaceRoll,
  type RunState,
  type UnitId,
  type UnitUid,
} from '../../core';
import { ChoiceHand } from '../components/ChoiceHand';
import { GainLoss } from '../components/GainLoss';
import { Gold, Icon } from '../components/Icon';
import {
  CarriedItems,
  ItemIcon,
  RarityRibbon,
  TraitBadge,
  UnitPortrait,
  rarityVars,
} from '../components/info';
import { WarbandNotes } from '../components/WarbandNotes';
import { stars } from '../format';
import { useGame } from '../store';
import { useFitScreen } from '../fit';
import '../places.css';

/**
 * An event, or a place built on one (spec 0059 steps 3 and 4): a quest board, a prisoner, a band on the
 * road or a bounty notice.
 * A place shows what it rolled; a choice made with one of your units asks which one first.
 */
export function EventScreen() {
  const { ctx, run, dispatch } = useGame();
  const [picking, setPicking] = useState<number | null>(null);
  const fitRef = useFitScreen<HTMLDivElement>();
  if (!run || run.phase.kind !== 'event') return null;
  const ph = run.phase;
  const ev = ctx.content.db.events[ph.event];
  if (!ev) return null;
  const choices = eventChoices(ctx, run, ph);
  const chosen = ph.chosen !== null ? choices[ph.chosen] : undefined;
  const pickFor = picking !== null && ph.chosen === null ? choices[picking] : undefined;
  return (
    <div className="screen center event-screen event-overlay">
      <div
        ref={fitRef}
        className="event-card event-hand"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-title"
      >
        <header className="event-top">
          <h1 id="event-title">{ev.title}</h1>
          <p className="event-text">
            {ph.rolled?.kind === 'band'
              ? bandText(ph.rolled)
              : ph.rolled?.kind === 'hoard' && ph.rolled.lost
                ? (ev.lostText ?? ev.text)
                : ev.text}
          </p>
        </header>
        {ph.rolled && <PlaceRolled rolled={ph.rolled} run={run} />}
        {chosen ? (
          <>
            <p className="event-result">
              {ph.fought === 'lost' ? (chosen.lostResult ?? chosen.result) : chosen.result}
            </p>
            {ph.came ? (
              <GainLoss result={ph.came} />
            ) : (
              <Outcome choice={chosen} fought={ph.fought} spoils={ph.spoils} />
            )}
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
          <ChoiceHand
            choices={choices}
            blocked={(c) => eventChoiceBlocked(ctx, run, c)}
            hidden={(c) => choiceHidden(ctx, run, c)}
            onPlay={(i) => (choices[i]?.pick ? setPicking(i) : dispatch({ type: 'eventChoose', index: i }))}
            canLeave={ev.canLeave === true}
            onWalkAway={() => dispatch({ type: 'leaveNode' })}
          />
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
        <figure className="place-unit" style={rarityVars(rolled.unit)}>
          <RarityRibbon def={rolled.unit} />
          <UnitPortrait def={rolled.unit} size={88} />
          <figcaption>
            <b>{d?.name}</b>
            <span>
              {stars(d?.stars ?? 1)} {ctx.config.units.rarities[(d?.rarity ?? 1) - 1]}
            </span>
          </figcaption>
        </figure>
        <p className="place-note">
          Caged and guarded by <b>{guards}</b>.
        </p>
      </div>
    );
  }
  if (rolled.kind === 'contract') {
    if (rolled.target === null)
      return (
        <p className="place-note">
          {run.bounty
            ? 'You already hold a bounty. Only one at a time.'
            : 'The notice is torn and unreadable.'}
        </p>
      );
    return null;
  }
  // A hoard (spec 0060): its prize shows inside each choice card (the reward row).
  if (rolled.kind !== 'band') return null;
  const band = db.bands[rolled.band];
  const deal = band?.deal === 'trade' ? 'Offers in trade' : 'Would join you';
  // The band in three groups (spec 0090): the side that fights a duel, champion first; the rest; the offer.
  const side = duelSide(ctx, rolled);
  const rest = rolled.members.map((_, i) => i).filter((i) => !side.includes(i));
  const tile = (
    def: UnitId,
    items: readonly ItemId[],
    kind: 'champ' | 'duel' | 'rest' | 'offer',
    key: number,
  ) => (
    <figure key={key} className={`band-tile ${kind}`}>
      <span className="band-medal">
        <UnitPortrait def={def} size={50} animate={false} />
        {kind === 'champ' && <span className="band-role">Champion</span>}
        <CarriedItems items={items} size={18} />
      </span>
      <figcaption>
        <b>{db.units[def]?.name}</b>
        <span className="band-stars" aria-label={`${db.units[def]?.stars ?? 1} stars`}>
          {stars(db.units[def]?.stars ?? 1)}
        </span>
      </figcaption>
    </figure>
  );
  const member = (i: number, kind: 'champ' | 'duel' | 'rest') => {
    const m = rolled.members[i];
    return m ? tile(m.def, m.items, kind, i) : null;
  };
  return (
    <div className="band-roster">
      <section className="band-group duel" aria-label="Fights the duel">
        <span className="band-group-k">Fights the duel</span>
        <div className="band-tiles">{side.map((i, k) => member(i, k === 0 ? 'champ' : 'duel'))}</div>
      </section>
      {rest.length > 0 && (
        <section className="band-group" aria-label="The rest of the band">
          <span className="band-group-k">The rest of the band</span>
          <div className="band-tiles">{rest.map((i) => member(i, 'rest'))}</div>
        </section>
      )}
      <section className="band-group offer" aria-label={deal}>
        <span className="band-group-k">{deal}</span>
        <div className="band-tiles">{tile(rolled.offer, [], 'offer', -1)}</div>
      </section>
    </div>
  );
}

/**
 * What a choice came to (spec 0090), under its result in the reward card's rows: what you got (the fight's
 * gold and item, the unit that joined) and what it cost (gold paid, health lost, a duel's wounds).
 */
function Outcome({
  choice,
  fought,
  spoils,
}: {
  choice: EventChoice;
  fought: EventPhase['fought'];
  spoils: EventPhase['spoils'];
}) {
  const { ctx } = useGame();
  const db = ctx.content.db;
  const lost = fought === 'lost';
  const gold = spoils?.gold ?? 0;
  const item = lost ? null : (spoils?.item ?? null);
  const unit = lost ? undefined : choice.reward?.unit;
  const got = gold > 0 || item !== null || unit !== undefined;
  const cost: ReactNode[] = [];
  if (choice.pay) cost.push(<Gold key="pay" amount={`${choice.pay} gold paid`} size={18} />);
  if (lost && spoils?.health)
    cost.push(
      <span key="hp" className="hand-reward-v">
        <Icon name="heart" size={18} /> {spoils.health} health
      </span>,
    );
  // A health risk is already counted above, in what it took; any other (wounds) is named here.
  if (lost && choice.risk && !spoils?.health)
    cost.push(
      <span key="wound" className="hand-reward-v">
        <Icon name="wound" size={18} />{' '}
        {choice.risk.replace(/^If you lose:\s*/i, '').replace(/^./, (c) => c.toUpperCase())}
      </span>,
    );
  if (!got && cost.length === 0) return null;
  return (
    <div className="event-outcome">
      {got && (
        <div className="hand-reward">
          <span className="hand-reward-k">You got</span>
          {gold > 0 && (
            <span className="hand-reward-v">
              <Icon name="coin" size={20} className="hand-coin" />
              {gold} gold
            </span>
          )}
          {item && (
            <span className="hand-reward-v">
              <ItemIcon id={item} size={26} />
              {db.items[item]?.name ?? item}
            </span>
          )}
          {unit && (
            <span className="hand-reward-v">
              <UnitPortrait def={unit} size={30} animate={false} />
              {db.units[unit]?.name ?? unit} joins you
            </span>
          )}
        </div>
      )}
      {cost.length > 0 && (
        <div className="hand-risk">
          <span className="hand-risk-k">{lost ? 'It cost you' : 'You paid'}</span>
          {cost}
        </div>
      )}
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
  // A transfer (sellPicked) pays the unit's cost plus a bonus: each unit shows its exact price.
  const sale = choice.outcomes.find((o) => o.kind === 'sellPicked');
  const priceOf = (def: UnitId): number | null =>
    sale ? (ctx.content.db.units[def]?.cost ?? 1) * ctx.config.units.goldPerCost + sale.bonus : null;
  const toggle = (uid: UnitUid): void => {
    if (count === 1) return onPick([uid]);
    setChosen((c) => (c.includes(uid) ? c.filter((x) => x !== uid) : c.length < count ? [...c, uid] : c));
  };
  return (
    <div className="choices">
      <p className="place-note">
        <b>{choice.label.replace(/\.$/, '')}</b>.{' '}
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
              {u.god && <TraitBadge id={u.god} size={18} />}
              {priceOf(u.def) !== null && (
                <span className="pick-price">
                  +<Gold amount={priceOf(u.def) ?? 0} size={16} />
                </span>
              )}
              {/* What it carries into the duel; an empty row keeps the cards one height. */}
              <span className="pick-items">
                <CarriedItems items={u.items} size={22} />
              </span>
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
