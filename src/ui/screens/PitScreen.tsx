import {
  autoPitPlacement,
  draftDone,
  pitBets,
  pitHalf,
  pitPickBlocked,
  type MinigamePhase,
  type PitSide,
} from '../../core';
import { Icon } from '../components/Icon';
import { ItemIcon, UnitPortrait, UnitTooltip } from '../components/info';
import { MapDialog } from '../components/MapDialog';
import { Tip } from '../components/Tip';
import { useGame } from '../store';

/**
 * The Fighting Pit (spec 0105). This is the working baseline: the choice, the bet, the draft and an
 * automatic placement. The look comes from the design suggestions round (AC-14).
 */
export function PitChooseScreen() {
  const { run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'pit') return null;
  return (
    <MapDialog
      title="Fighting Pit"
      lede="Draft a side against the pit's own picker and bet on it, or back a band."
    >
      <div className="minigame-actions">
        <button className="btn primary" onClick={() => void dispatch({ type: 'pitMode', mode: 'join' })}>
          Join in the fun
        </button>
        <button className="btn" onClick={() => void dispatch({ type: 'pitMode', mode: 'wager' })}>
          Wager
        </button>
        <button className="btn" onClick={() => void dispatch({ type: 'leaveNode' })}>
          Leave
        </button>
      </div>
    </MapDialog>
  );
}

const SIDE: Record<PitSide, string> = { you: 'You', them: 'The pit' };

/** The draft inside the pit: bet, pick in turn, then fight. */
export function PitDraft({ ph }: { ph: MinigamePhase }) {
  const { ctx, run, dispatch } = useGame();
  const setup = ph.setup;
  if (!run || setup.game !== 'pit') return null;
  const db = ctx.content.db;
  const st = ph.state;
  const d = st.draft;
  const half = pitHalf(setup);
  const leave = (
    <button className="btn" onClick={() => void dispatch({ type: 'minigameChoose', choice: 'leave' })}>
      Leave
    </button>
  );

  if (st.stage === 'done') {
    const bet = st.bet?.amount ?? 0;
    const said =
      st.outcome === 'won'
        ? bet
          ? `Your side won: you take ${bet * ctx.config.places.pit.payMult} gold.`
          : 'Your side won.'
        : st.outcome === 'refund'
          ? bet
            ? `A draw: your ${bet} gold comes back.`
            : 'A draw.'
          : bet
            ? `Your side lost, and your ${bet} gold with it.`
            : 'Your side lost.';
    return (
      <>
        <p className="event-text">{said}</p>
        <div className="minigame-actions">{leave}</div>
      </>
    );
  }

  const coin = (
    <p className="event-text">
      The coin says {setup.first === 'you' ? 'you pick first' : 'the pit picks first'}.
    </p>
  );
  if (!st.bet || !d) {
    return (
      <>
        {coin}
        <p className="event-text">
          {setup.fighters.length} fighters and {setup.items.length} items on the table: each side takes{' '}
          {half.fighters} and {half.items}. Bet before the first pick; once placed, it stays.
        </p>
        <div className="minigame-actions">
          {pitBets(ctx, run.gold).map(({ bet, blocked }) => (
            <button
              key={bet}
              className={`btn ${bet ? '' : 'primary'}`}
              disabled={blocked !== null}
              title={blocked ?? undefined}
              onClick={() => void dispatch({ type: 'pitBet', bet })}
            >
              {bet ? (
                <>
                  Bet {bet} <Icon name="coin" size={16} />
                </>
              ) : (
                'Just watch'
              )}
              {blocked && <small> ({blocked})</small>}
            </button>
          ))}
          {leave}
        </div>
      </>
    );
  }

  const owner = (kind: 'fighters' | 'items', i: number): PitSide | null =>
    d.you[kind].includes(i) ? 'you' : d.them[kind].includes(i) ? 'them' : null;
  const done = draftDone(setup, d);
  const card = (kind: 'fighter' | 'item', id: string, i: number) => {
    const key = kind === 'fighter' ? 'fighters' : 'items';
    const who = owner(key, i);
    const why = who ? null : pitPickBlocked(setup, d, 'you', kind, i);
    const name = kind === 'fighter' ? db.units[id]?.name : db.items[id]?.name;
    const art =
      kind === 'fighter' ? (
        <Tip content={<UnitTooltip def={id} />}>
          <span>
            <UnitPortrait def={id} size={56} animate={false} />
          </span>
        </Tip>
      ) : (
        <ItemIcon id={id} size={48} />
      );
    return (
      <li key={`${kind}-${i}`} className={`place-unit ${who ? `pit-${who}` : ''}`}>
        {art}
        <b>{name}</b>
        {who ? (
          <span>{SIDE[who]}</span>
        ) : (
          <button
            className="btn"
            disabled={why !== null}
            title={why ?? undefined}
            aria-label={`Take ${name}${why ? `. ${why}` : ''}`}
            onClick={() => void dispatch({ type: 'pitPick', kind, index: i })}
          >
            Take
          </button>
        )}
      </li>
    );
  };
  const count = (side: PitSide) =>
    `${SIDE[side]}: ${d[side].fighters.length} of ${half.fighters} fighters, ${d[side].items.length} of ${half.items} items`;
  return (
    <>
      <p className="event-text">
        {done ? 'The draft is done.' : d.turn === 'you' ? 'Your pick.' : 'The pit is picking.'} {count('you')}
        . {count('them')}.{st.bet.amount ? ` Your bet: ${st.bet.amount} gold.` : ' You are watching.'}
      </p>
      <ul className="place-row">{setup.fighters.map((id, i) => card('fighter', id, i))}</ul>
      <ul className="place-row">{setup.items.map((id, i) => card('item', id, i))}</ul>
      <div className="minigame-actions">
        <button
          className="btn primary"
          disabled={!done}
          title={done ? undefined : 'Finish the draft first'}
          onClick={() => void dispatch({ type: 'pitFight', ...autoPitPlacement(ctx, setup, d) })}
        >
          Fight
        </button>
      </div>
    </>
  );
}
