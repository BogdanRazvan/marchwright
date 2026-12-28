import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { BattleUnitSetup, GameCtx, MinigamePhase } from '../../core';
import { isPlaceGame, isSkillGame, playBlocked, rulesOf, scoreRange } from '../../core';
import { PLACE_UI } from '../minigames/registry';
import { Gold, Icon } from '../components/Icon';
import { CarriedItems, ItemIcon, RarityRibbon, UnitPortrait, rarityVars } from '../components/info';
import { stars } from '../format';
import { useGame } from '../store';
import { useFitScreen } from '../fit';
import { Bones } from '../minigames/Bones';
import { Cannon } from '../minigames/Cannon';
import { Memory } from '../minigames/Memory';
import { PitDraft } from './PitScreen';
import '../places.css';

/** Each game's name and one line of rules (spec 0059 steps 5 and 6). */
const BASE_GAMES = {
  pit: {
    title: 'Fighting Pit',
    rules:
      'Draft fighters and items against the pit, one pick and then two each in turn, then your side fights theirs.',
  },
  wager: {
    title: 'The Wager Pit',
    rules: 'Two evenly matched bands fight it out. Pick one and bet on it: a win pays double.',
  },
  bones: {
    title: 'Bones',
    rules: 'Roll the bone die to fill the pot. Stop any time and keep it, but too many bones lose it all.',
  },
  memory: {
    title: 'Memory of the Fallen',
    rules: 'Turn two cards a try and find the pairs of the fallen before your tries run out.',
  },
  catapult: {
    title: 'The Cannon',
    rules: 'Set the angle and power, mind the wind, and hit the tower. The first hit wins.',
  },
};

/** Every game's name and rules: the panel and Pit games above, the spec 0111 games from their own files. */
export const GAMES: Record<MinigamePhase['game'], { title: string; rules: string }> = {
  ...BASE_GAMES,
  ...PLACE_UI,
};

/**
 * The skill game started in this page (its run seed and place). A skill game's progress lives only in its
 * panel, so one that loads mid play was left by a reload: it counts as played and lost (review finding),
 * or a reload would be a free retry with the layout already known.
 */
let startedHere: string | null = null;

/**
 * A minigame place (spec 0059 step 5, spec 0110): the intro with its stake and reward, the game, and how it
 * ended. The wager's fight plays on the battle screen.
 */
export function MinigameScreen() {
  const { ctx, run, dispatch } = useGame();
  const [side, setSide] = useState<0 | 1 | null>(null);
  const fitRef = useFitScreen<HTMLDivElement>();
  const finish = useCallback((score: number) => void dispatch({ type: 'minigameFinish', score }), [dispatch]);
  const here = run?.phase.kind === 'minigame' ? `${run.seed}:${run.phase.node}` : null;
  const skill = run?.phase.kind === 'minigame' && isSkillGame(run.phase.game) ? run.phase.game : null;
  // A spec 0111 game played in the panel names its own forfeit score; one played in the core needs none.
  const placeForfeit =
    run?.phase.kind === 'minigame' && isPlaceGame(run.phase.game)
      ? PLACE_UI[run.phase.game].forfeit
      : undefined;
  const forfeit =
    (skill !== null || placeForfeit !== undefined) &&
    run?.phase.kind === 'minigame' &&
    run.phase.state.stage === 'playing' &&
    startedHere !== here;
  useEffect(() => {
    if (!forfeit) return;
    // The worst score: the bottom of the range.
    const score = skill ? scoreRange(ctx, skill).min : placeForfeit;
    if (score !== undefined) dispatch({ type: 'minigameFinish', score });
  }, [forfeit, skill, placeForfeit, ctx, dispatch]);
  if (!run || run.phase.kind !== 'minigame') return null;
  const ph = run.phase;
  const db = ctx.content.db;
  const cfg = ctx.config.places.minigame;
  const st = ph.state;
  const setup = ph.setup;
  const game = GAMES[ph.game];
  const choose = (choice: 'play' | 'leave', extra: object = {}): void => {
    if (choice === 'play') startedHere = `${run.seed}:${ph.node}`;
    dispatch({ type: 'minigameChoose', choice, ...extra });
  };

  const line = (team: readonly BattleUnitSetup[], size = 56) => (
    <div className="place-row">
      {team.map((m, i) => (
        <figure key={i} className="place-unit" style={rarityVars(m.def)}>
          <RarityRibbon def={m.def} />
          <UnitPortrait def={m.def} size={size} animate={false} />
          <CarriedItems items={m.items} />
          <figcaption>
            <b>{db.units[m.def]?.name}</b>
            <span>{stars(db.units[m.def]?.stars ?? 1)}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
  /** How the game ended: the verdict, what it cost or paid, and any unit or item won. */
  const result = (): ReactNode => {
    const paid = st.paid;
    // A lost wager still pays a little gold, but it reads as a loss.
    const lostBet = ph.setup.game === 'wager' && st.outcome === 'lost';
    const verdict =
      panelVerdict(ph, cfg) ??
      (st.outcome === 'refund'
        ? 'Both sides fell together. Your bet comes back.'
        : st.outcome === 'stopped'
          ? 'You call it a day and take what is banked.'
          : st.outcome === 'won'
            ? 'You win.'
            : lostBet
              ? 'Your band lost, and your bet with it. The pit still pays for the fight.'
              : 'You lose. It cost you no health.');
    return (
      <>
        <p
          className={`event-result ${lostBet ? '' : (paid?.gold ?? 0) > 0 || st.joined || st.prizes?.length ? 'is-gain' : (paid?.gold ?? 0) < 0 || st.outcome === 'lost' ? '' : 'is-even'}`}
        >
          {verdict}
        </p>
        {paid && paid.gold < 0 ? (
          <p className="place-note">
            It cost you{' '}
            <span className="loss">
              −<Gold amount={-paid.gold} size={18} />
            </span>
            .
          </p>
        ) : null}
        {st.prizes && st.prizes.length > 0 && (
          <div className="place-row">
            {st.prizes.map((id, i) =>
              db.units[id] ? (
                <figure key={i} className="place-unit" style={rarityVars(id)}>
                  <RarityRibbon def={id} />
                  <UnitPortrait def={id} size={64} animate={false} />
                  <figcaption>
                    <b>{db.units[id]?.name}</b>
                    <span>joins you</span>
                  </figcaption>
                </figure>
              ) : (
                <figure key={i} className="place-unit">
                  <ItemIcon id={id} size={56} />
                  <figcaption>
                    <b>{db.items[id]?.name}</b>
                    <span>yours</span>
                  </figcaption>
                </figure>
              ),
            )}
          </div>
        )}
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
        {st.joined && (
          <div className="place-row">
            <figure className="place-unit" style={rarityVars(st.joined)}>
              <RarityRibbon def={st.joined} />
              <UnitPortrait def={st.joined} size={64} animate={false} />
              <figcaption>
                <b>{db.units[st.joined]?.name}</b>
                <span>joins you</span>
              </figcaption>
            </figure>
          </div>
        )}
      </>
    );
  };
  let body: ReactNode = null;
  let board = false;
  let actions: ReactNode = null;
  const leaveBtn = (
    <button className="btn" onClick={() => choose('leave')}>
      Leave
    </button>
  );

  if (setup.game === 'pit') {
    body = <PitDraft ph={ph} />;
  } else if (st.stage === 'playing' && forfeit) {
    body = <p className="event-text">You walked away mid-game. It counts as played.</p>;
  } else if (
    (isSkillGame(setup.game) || setup.game === 'bones' || isPlaceGame(setup.game)) &&
    (st.stage === 'playing' || (st.stage === 'done' && (startedHere === here || boardRebuilds(setup.game))))
  ) {
    // The game's board stays up when it ends, with the result under it and Continue (no separate screen).
    // A panel game reloaded after it ended cannot rebuild its board, so it falls to the result screen below.
    board = true;
    const over = st.stage === 'done';
    const end = over ? () => {} : finish;
    const play =
      setup.game === 'catapult' ? (
        <Cannon target={setup.target} wind={setup.wind} finish={end} />
      ) : setup.game === 'memory' ? (
        <Memory cards={setup.cards} finish={end} />
      ) : setup.game === 'bones' ? (
        <Bones rolls={setup.rolls} rolled={st.rolled ?? 0} pot={st.pot ?? 0} bones={st.bones ?? 0} />
      ) : isPlaceGame(setup.game) ? (
        (() => {
          const Play = PLACE_UI[setup.game].Play;
          return <Play ph={ph} finish={end} />;
        })()
      ) : null;
    const ui = isPlaceGame(setup.game) ? PLACE_UI[setup.game] : null;
    const endLabel = ui?.endLabel ? ui.endLabel(ph) : null;
    body = (
      <>
        <div className="minigame-board" inert={over}>
          {play}
        </div>
        {over && !endLabel && <div className="minigame-board-result">{result()}</div>}
      </>
    );
    if (over)
      actions = (
        <button className="btn primary" onClick={() => choose('leave')}>
          {endLabel ?? 'Continue'}
        </button>
      );
  } else if (st.stage === 'done') {
    body = result();
    actions = (
      <button className="btn primary" onClick={() => choose('leave')}>
        Continue
      </button>
    );
  } else if (
    st.stage === 'intro' &&
    (isSkillGame(setup.game) || setup.game === 'bones' || isPlaceGame(setup.game))
  ) {
    const prize = setup.game === 'memory' ? setup.prize : null;
    const risk = isPlaceGame(setup.game)
      ? PLACE_UI[setup.game].risk?.(cfg)
      : setup.game === 'bones'
        ? `The pot, if you roll ${cfg.bones.bust} bones.`
        : undefined;
    const fee = setup.game === 'memory' ? cfg.memory.fee : 0;
    const bar = isPlaceGame(setup.game)
      ? (rulesOf(setup.game).blocked?.(ctx, run.gold) ?? null)
      : playBlocked(ctx, setup.game, run.gold);
    // Play and Leave as a hand of cards, like an event's choices (spec 0090): a click plays at once.
    body = (
      <div className="hand-wrap">
        <div className="hand" role="group" aria-label="Your choices">
          <div className="hand-slot" style={{ '--r': '-1deg', '--y': '3px' } as CSSProperties}>
            <button
              type="button"
              className={`hand-card ${bar ? 'barred' : ''}`}
              aria-disabled={bar ? true : undefined}
              onClick={() => {
                if (!bar) choose('play');
              }}
              autoFocus
            >
              <span className="hand-face">
                <span className="hand-kind">
                  <Icon name="swords" size={26} />
                  <span>Play</span>
                </span>
                <b className="hand-title">Take your turn</b>
                <span className="hand-reward">
                  <span className="hand-reward-k">You get</span>
                  <span className="hand-reward-v">
                    <Icon name="coin" size={20} className="hand-coin" />
                    {panelReward(ph, cfg)}
                  </span>
                  {prize && (
                    <span className="hand-reward-v">
                      <UnitPortrait def={prize} size={30} animate={false} />
                      {db.units[prize]?.name} for all {cfg.memory.pairs} pairs
                    </span>
                  )}
                </span>
                {risk && (
                  <span className="hand-risk">
                    <span className="hand-risk-k">It can cost</span>
                    <span className="hand-risk-v">{risk}</span>
                  </span>
                )}
                {fee > 0 && (
                  <span className="hand-risk">
                    <span className="hand-risk-k">It costs</span>
                    <span className="hand-risk-v">
                      <Gold amount={fee} size={18} /> to sit down
                    </span>
                  </span>
                )}
              </span>
              {bar && (
                <>
                  <span className="hand-stamp" aria-hidden="true">
                    Barred
                  </span>
                  <span className="hand-why">
                    <Icon name="lock" size={16} />
                    {bar}
                  </span>
                </>
              )}
            </button>
          </div>
          <div className="hand-slot" style={{ '--r': '1deg', '--y': '3px' } as CSSProperties}>
            <button type="button" className="hand-card" onClick={() => choose('leave')}>
              <span className="hand-face">
                <span className="hand-kind">
                  <Icon name="close" size={26} />
                  <span>Leave</span>
                </span>
                <b className="hand-title">Walk on</b>
                <span className="hand-detail">Nothing won, nothing lost.</span>
              </span>
            </button>
          </div>
        </div>
      </div>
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
            {line(setup.sides[k] ?? [], 44)}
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
  }

  const panel = board;
  // The game opens as a dialog over the act map, like an event (spec 0090).
  return (
    <div className="screen center event-screen event-overlay">
      <div
        ref={fitRef}
        className={`event-card event-hand minigame-card ${panel ? 'panel-game' : ''} ${setup.game === 'pit' ? 'pit-game' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="minigame-title"
      >
        <header className="event-top">
          <h1 id="minigame-title">{game.title}</h1>
          {st.stage === 'intro' && (
            <p className="event-text">
              {game.rules}
              {setup.game === 'wager' &&
                ` The pit adds ${cfg.wager.purse.win} gold if your band wins, ${cfg.wager.purse.loss} if not.`}
            </p>
          )}
        </header>
        {body}
        {actions && <div className="minigame-actions">{actions}</div>}
      </div>
    </div>
  );
}

type Cfg = GameCtx['config']['places']['minigame'];

/** A game whose board draws from the run state alone, so it can be shown again after a reload. */
function boardRebuilds(game: MinigamePhase['game']): boolean {
  return game === 'bones' || (isPlaceGame(game) && PLACE_UI[game].forfeit === undefined);
}

/** What a panel game pays, in a line for its intro (spec 0110). */
function panelReward(ph: MinigamePhase, cfg: Cfg): string {
  if (isPlaceGame(ph.game)) return PLACE_UI[ph.game].reward(cfg);
  switch (ph.game) {
    case 'bones':
      return `The pot, up to ${cfg.bones.maxGold} gold.`;
    case 'memory':
      return `${cfg.memory.goldPerPair} gold a pair, ${cfg.memory.tries} tries for ${cfg.memory.pairs} pairs.`;
    case 'catapult':
      return `${cfg.catapult.gold} gold for a hit, ${cfg.catapult.shots} shots to land one.`;
    default:
      return '';
  }
}

/** How a panel game ended, in a line; null for the warband games. */
function panelVerdict(ph: MinigamePhase, cfg: Cfg): string | null {
  if (isPlaceGame(ph.game)) return PLACE_UI[ph.game].verdict(ph, cfg);
  const st = ph.state;
  switch (ph.game) {
    case 'catapult':
      return st.score
        ? 'A hit! The tower is struck.'
        : `All ${cfg.catapult.shots} shots missed. The tower stands.`;
    case 'memory': {
      const pairs = ph.setup.game === 'memory' ? ph.setup.cards.length / 2 : cfg.memory.pairs;
      const got = st.score ?? 0;
      return got >= pairs
        ? `All ${pairs} pairs found.`
        : got === 0
          ? 'No pairs found.'
          : `${got} of ${pairs} pairs found.`;
    }
    case 'bones':
      return (st.bones ?? 0) >= cfg.bones.bust
        ? `Bust: ${cfg.bones.bust} bones. The pot is lost.`
        : (st.pot ?? 0) >= cfg.bones.maxGold
          ? 'The pot is full.'
          : st.outcome === 'lost'
            ? 'You stop with an empty pot.'
            : 'You stop and take the pot.';
    default:
      return null;
  }
}
