import { useState, type ReactNode } from 'react';
import type { BattleUnitSetup, MinigamePhase, OwnedUnit, UnitUid } from '../../core';
import { unitPower, wagerPayout } from '../../core';
import { Gold } from '../components/Icon';
import { ItemIcon, UnitPortrait } from '../components/info';
import { stars } from '../format';
import { useGame } from '../store';
import '../places.css';

/** Each game's name and one line of rules (spec 0059 step 5). */
const GAMES: Record<MinigamePhase['game'], { title: string; rules: string }> = {
  wager: {
    title: 'The Wager Pit',
    rules: 'Two bands fight it out. Back one: the weaker side pays more if it wins.',
  },
  puzzle: {
    title: 'The Puzzle Board',
    rules: 'A set enemy line. Beat it with your 3 strongest units, placed once.',
  },
  gauntlet: {
    title: 'The Gauntlet',
    rules: 'One of your units against waves of 1, 2 and 3. Its wounds carry over; stop when you like.',
  },
  brawl: {
    title: 'The Tavern Brawl',
    rules: 'Your strongest unit against the house champion, one on one.',
  },
};

/**
 * A minigame place (spec 0059 step 5): the intro with its stake and reward, the gauntlet's panel between
 * waves, and how it ended. The fights themselves play on the battle screen.
 */
export function MinigameScreen() {
  const { ctx, run, dispatch } = useGame();
  const [side, setSide] = useState<0 | 1 | null>(null);
  const [pick, setPick] = useState<UnitUid | null>(null);
  if (!run || run.phase.kind !== 'minigame') return null;
  const ph = run.phase;
  const db = ctx.content.db;
  const cfg = ctx.config.places.minigame;
  const st = ph.state;
  const setup = ph.setup;
  const game = GAMES[ph.game];
  const choose = (choice: 'play' | 'next' | 'stop' | 'leave', extra: object = {}) =>
    dispatch({ type: 'minigameChoose', choice, ...extra });
  const unitOf = (uid: UnitUid | null | undefined): OwnedUnit | undefined =>
    run.units.find((u) => u.uid === uid);

  const line = (team: readonly BattleUnitSetup[], size = 56) => (
    <div className="place-row">
      {team.map((m, i) => (
        <figure key={i} className="place-unit">
          <UnitPortrait def={m.def} size={size} animate={false} />
          <figcaption>
            <b>{db.units[m.def]?.name}</b>
            <span>{stars(db.units[m.def]?.stars ?? 1)}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
  const mine = (u: OwnedUnit | undefined, note?: string) =>
    u && (
      <figure className="place-unit">
        <UnitPortrait def={u.def} size={64} animate={false} />
        <figcaption>
          <b>{db.units[u.def]?.name}</b>
          <span>
            {stars(db.units[u.def]?.stars ?? 1)}
            {note ? ` ${note}` : ''}
          </span>
        </figcaption>
      </figure>
    );

  let body: ReactNode = null;
  let actions: ReactNode = null;
  const leaveBtn = (
    <button className="btn" onClick={() => choose('leave')}>
      Leave
    </button>
  );

  if (st.stage === 'done') {
    const paid = st.paid;
    const verdict =
      st.outcome === 'refund'
        ? 'Both sides fell together. Your bet comes back.'
        : st.outcome === 'stopped'
          ? 'You call it a day and take what is banked.'
          : st.outcome === 'won'
            ? 'You win.'
            : 'You lose. It cost you no health.';
    body = (
      <>
        <p className="event-result">{verdict}</p>
        {paid && (paid.gold > 0 || paid.item) ? (
          <p className="place-note">
            You take {paid.gold > 0 && <Gold amount={paid.gold} size={18} />}
            {paid.gold > 0 && paid.item ? ' and ' : ''}
            {paid.item && (
              <>
                <ItemIcon id={paid.item} size={24} /> {db.items[paid.item]?.name}
              </>
            )}
            .
          </p>
        ) : null}
        {ph.game === 'brawl' && st.outcome === 'won' && (
          <p className="place-note">Your brawler keeps +{cfg.brawl.attackPct}% attack.</p>
        )}
        {(ph.game === 'brawl' || ph.game === 'gauntlet') && st.outcome === 'lost' && (
          <p className="place-note">Your unit is wounded.</p>
        )}
      </>
    );
    actions = (
      <button className="btn primary" onClick={() => choose('leave')}>
        Continue
      </button>
    );
  } else if (setup.game === 'gauntlet' && st.stage === 'between') {
    const wave = st.wave ?? 0;
    body = (
      <>
        <p className="event-text">
          Wave {wave} of {setup.waves.length} is down. Banked: <Gold amount={st.banked ?? 0} size={18} />
        </p>
        <div className="place-row">{mine(unitOf(st.unit), `${st.hp ?? 100}% health`)}</div>
        <p className="place-note">
          Wave {wave + 1} (worth <Gold amount={cfg.gauntlet.gold[wave] ?? 0} size={16} />
          ):
        </p>
        {line(setup.waves[wave] ?? [])}
      </>
    );
    actions = (
      <>
        <button className="btn primary" onClick={() => choose('next')}>
          Go on
        </button>
        <button className="btn" onClick={() => choose('stop')}>
          Stop with <Gold amount={st.banked ?? 0} size={16} />
        </button>
      </>
    );
  } else if (setup.game === 'wager') {
    const bets = cfg.wager.bets;
    body = (
      <div className="wager-sides">
        {([0, 1] as const).map((k) => (
          <button
            key={k}
            type="button"
            className={`btn wager-side ${side === k ? 'on' : ''}`}
            aria-pressed={side === k}
            onClick={() => setSide(k)}
          >
            <b>{k === 0 ? 'The near band' : 'The far band'}</b>
            <span className="dim small">Power {setup.power[k]}</span>
            {line(setup.sides[k] ?? [], 44)}
            <span className="small">
              A win on {bets[0]} pays{' '}
              <Gold amount={wagerPayout(ctx, setup.power, k, bets[0] ?? 5)} size={14} />
            </span>
          </button>
        ))}
      </div>
    );
    actions = (
      <>
        {bets.map((b) => (
          <button
            key={b}
            className="btn primary"
            disabled={side === null || run.gold < b}
            onClick={() => side !== null && choose('play', { side, bet: b })}
          >
            Bet <Gold amount={b} size={16} />
          </button>
        ))}
        {leaveBtn}
      </>
    );
  } else if (setup.game === 'puzzle') {
    const p = db.puzzles[setup.puzzle];
    const units = setup.units.map((uid) => unitOf(uid)).filter((u) => u !== undefined);
    body = (
      <>
        <p className="place-note">
          <b>{p?.name}</b>. {p?.hint} Win: a combined item. Lose: nothing.
        </p>
        {line(setup.enemy)}
        <p className="place-note">Yours to place:</p>
        <div className="place-row">{units.map((u) => mine(u))}</div>
      </>
    );
    actions = (
      <>
        <button className="btn primary" disabled={units.length === 0} onClick={() => choose('play')}>
          Place and play
        </button>
        {leaveBtn}
      </>
    );
  } else if (setup.game === 'gauntlet') {
    const total = cfg.gauntlet.gold.reduce((n, g) => n + g, 0);
    body = (
      <>
        <p className="place-note">
          Each wave won banks {cfg.gauntlet.gold.join(', then ')} gold ({total} in all). If your unit falls,
          you keep what is banked and it is wounded. Pick your runner:
        </p>
        <div className="place-pick">
          {run.units.map((u) => (
            <button
              key={u.uid}
              type="button"
              className={`btn place-pick-unit ${pick === u.uid ? 'on' : ''}`}
              aria-pressed={pick === u.uid}
              onClick={() => setPick(u.uid)}
            >
              <UnitPortrait def={u.def} size={56} animate={false} />
              <span>
                {db.units[u.def]?.name} {stars(db.units[u.def]?.stars ?? 1)}
                {u.wounded !== undefined ? ' (wounded)' : ''}
              </span>
            </button>
          ))}
        </div>
      </>
    );
    actions = (
      <>
        <button
          className="btn primary"
          disabled={pick === null}
          onClick={() => choose('play', { uid: pick })}
        >
          Run the gauntlet
        </button>
        {leaveBtn}
      </>
    );
  } else if (setup.game === 'brawl') {
    const u = unitOf(setup.unit);
    const champ = setup.champion;
    body = (
      <>
        <p className="place-note">
          Win: <Gold amount={cfg.brawl.gold} size={16} /> and +{cfg.brawl.attackPct}% attack on your brawler.
          Lose: it is wounded.
        </p>
        <div className="place-row brawl-row">
          {mine(u, `power ${u ? unitPower(ctx, u) : 0}`)}
          <span className="brawl-vs">against</span>
          <figure className="place-unit champion">
            <UnitPortrait def={champ.def} size={64} animate={false} />
            <figcaption>
              <b>{db.units[champ.def]?.name}</b>
              <span>
                {stars(db.units[champ.def]?.stars ?? 1)} power {unitPower(ctx, champ)}
              </span>
            </figcaption>
          </figure>
        </div>
      </>
    );
    actions = (
      <>
        <button className="btn primary" disabled={!u} onClick={() => choose('play')}>
          Step into the ring
        </button>
        {leaveBtn}
      </>
    );
  }

  return (
    <div className="screen center event-screen">
      <div className="event-card minigame-card">
        <h1>{game.title}</h1>
        <div className="event-rule" aria-hidden="true" />
        {st.stage === 'intro' && <p className="event-text">{game.rules}</p>}
        {body}
        <div className="minigame-actions">{actions}</div>
      </div>
    </div>
  );
}
