import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { BattleUnitSetup, GameCtx, MinigamePhase, OwnedUnit, UnitUid } from '../../core';
import { isSkillGame, scoreRange, unitPower, wagerPayout } from '../../core';
import { Gold, Icon } from '../components/Icon';
import { CarriedItems, ItemIcon, RarityRibbon, UnitPortrait, rarityVars } from '../components/info';
import { stars } from '../format';
import { useGame } from '../store';
import { useFitScreen } from '../fit';
import { Archery } from '../minigames/Archery';
import { Arrows } from '../minigames/Arrows';
import { Bones, DieFace } from '../minigames/Bones';
import { Bridge } from '../minigames/Bridge';
import { Catapult } from '../minigames/Catapult';
import { Memory } from '../minigames/Memory';
import { Shell } from '../minigames/Shell';
import { PitDraft } from './PitScreen';
import '../places.css';

/** Each game's name and one line of rules (spec 0059 steps 5 and 6). */
export const GAMES: Record<MinigamePhase['game'], { title: string; rules: string }> = {
  pit: {
    title: 'Fighting Pit',
    rules: 'Take turns drafting fighters and items with the pit, then your side fights theirs.',
  },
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
    rules: 'One of your units against waves of 2, 3 and 4. Its wounds carry over; stop when you like.',
  },
  brawl: {
    title: 'The Tavern Brawl',
    rules: 'Your strongest units against the house champion and its crew, 2 against 2 or 3 against 3.',
  },
  archery: {
    title: 'The Archery Range',
    rules: 'Three shots. Loose as the moving target crosses the line.',
  },
  bones: {
    title: 'Bones',
    rules: 'Roll the bone die: each number adds to the pot. Stop any time. A skull loses the pot.',
  },
  memory: {
    title: 'Memory of the Fallen',
    rules: 'Twelve cards, six pairs of the fallen. Ten tries of two flips to find them.',
  },
  shell: {
    title: 'The Shell Game',
    rules: 'Mark the coin, watch the cups, pick one. Each round is faster. Cash out between rounds.',
  },
  arrows: {
    title: 'The Arrow Storm',
    rules: 'Twenty arrows in fifteen seconds. Keep your shield under them.',
  },
  catapult: {
    title: 'The Catapult',
    rules: 'Three stones at the tower. Set the angle and the power, and mind the wind.',
  },
  bridge: {
    title: 'The Rope Bridge',
    rules: 'Twelve seconds across. Keep the sway in the middle, through the gusts.',
  },
};

/**
 * The skill game started in this page (its run seed and place). A skill game's progress lives only in its
 * panel, so one that loads mid play was left by a reload: it counts as played and lost (review finding),
 * or a reload would be a free retry with the layout already known.
 */
let startedHere: string | null = null;

/**
 * A minigame place (spec 0059 step 5): the intro with its stake and reward, the gauntlet's panel between
 * waves, and how it ended. The fights themselves play on the battle screen.
 */
export function MinigameScreen() {
  const { ctx, run, dispatch } = useGame();
  const [side, setSide] = useState<0 | 1 | null>(null);
  const [pick, setPick] = useState<UnitUid | null>(null);
  const fitRef = useFitScreen<HTMLDivElement>();
  const finish = useCallback((score: number) => void dispatch({ type: 'minigameFinish', score }), [dispatch]);
  const here = run?.phase.kind === 'minigame' ? `${run.seed}:${run.phase.node}` : null;
  const skill = run?.phase.kind === 'minigame' && isSkillGame(run.phase.game) ? run.phase.game : null;
  const forfeit =
    skill !== null &&
    run?.phase.kind === 'minigame' &&
    run.phase.state.stage === 'playing' &&
    startedHere !== here;
  useEffect(() => {
    if (!forfeit || !skill) return;
    // The worst score: the bottom of the range, or every arrow through in the arrow storm.
    const { min, max } = scoreRange(ctx, skill);
    dispatch({ type: 'minigameFinish', score: skill === 'arrows' ? max : min });
  }, [forfeit, skill, ctx, dispatch]);
  if (!run || run.phase.kind !== 'minigame') return null;
  const ph = run.phase;
  const db = ctx.content.db;
  const cfg = ctx.config.places.minigame;
  const st = ph.state;
  const setup = ph.setup;
  const game = GAMES[ph.game];
  const choose = (choice: 'play' | 'next' | 'stop' | 'leave', extra: object = {}): void => {
    if (choice === 'play') startedHere = `${run.seed}:${ph.node}`;
    dispatch({ type: 'minigameChoose', choice, ...extra });
  };
  const unitOf = (uid: UnitUid | null | undefined): OwnedUnit | undefined =>
    run.units.find((u) => u.uid === uid);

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
  const mine = (u: OwnedUnit | undefined, note?: string) =>
    u && (
      <figure key={u.uid} className="place-unit" style={rarityVars(u.def)}>
        <RarityRibbon def={u.def} />
        <UnitPortrait def={u.def} size={64} animate={false} />
        <CarriedItems items={u.items} />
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

  if (setup.game === 'pit') {
    body = <PitDraft ph={ph} />;
  } else if (st.stage === 'playing' && forfeit) {
    body = <p className="event-text">You walked away mid game. It counts as played.</p>;
  } else if (st.stage === 'playing') {
    body =
      setup.game === 'archery' ? (
        <Archery shots={setup.shots} finish={finish} />
      ) : setup.game === 'arrows' ? (
        <Arrows arrows={setup.arrows} finish={finish} />
      ) : setup.game === 'catapult' ? (
        <Catapult target={setup.target} wind={setup.wind} finish={finish} />
      ) : setup.game === 'bridge' ? (
        <Bridge gusts={setup.gusts} finish={finish} />
      ) : setup.game === 'memory' ? (
        <Memory cards={setup.cards} finish={finish} />
      ) : setup.game === 'bones' ? (
        <Bones rolls={setup.rolls} rolled={st.rolled ?? 0} pot={st.pot ?? 0} />
      ) : setup.game === 'shell' ? (
        <Shell rounds={setup.rounds} round={st.round ?? 0} />
      ) : null;
  } else if (st.stage === 'done') {
    const paid = st.paid;
    const verdict =
      panelVerdict(ph, cfg.maxGold) ??
      (st.outcome === 'refund'
        ? 'Both sides fell together. Your bet comes back.'
        : st.outcome === 'stopped'
          ? 'You call it a day and take what is banked.'
          : st.outcome === 'won'
            ? 'You win.'
            : 'You lose. It cost you no health.');
    body = (
      <>
        {ph.game === 'bones' && st.outcome === 'lost' && <DieFace face={0} size={80} />}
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
  } else if (
    st.stage === 'intro' &&
    (isSkillGame(setup.game) || setup.game === 'bones' || setup.game === 'shell')
  ) {
    const prize = setup.game === 'memory' ? setup.prize : null;
    // Play and Leave as a hand of cards, like an event's choices (spec 0090): a click plays at once.
    body = (
      <div className="hand-wrap">
        <div className="hand" role="group" aria-label="Your choices">
          <div className="hand-slot" style={{ '--r': '-1deg', '--y': '3px' } as CSSProperties}>
            <button type="button" className="hand-card" onClick={() => choose('play')} autoFocus>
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
              </span>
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
    const ours = setup.units.map((uid) => unitOf(uid)).filter((u) => u !== undefined);
    const n = setup.house.length;
    body = (
      <>
        <p className="place-note">
          {n} against {n}. Win: <Gold amount={cfg.brawl.gold} size={16} /> and +{cfg.brawl.attackPct}% attack
          on each of your brawlers. Lose: they are wounded.
        </p>
        {ours.length === n ? (
          <div className="brawl-row">
            <div className="place-row">{ours.map((u) => mine(u, `base power ${unitPower(ctx, u)}`))}</div>
            <span className="brawl-vs">against</span>
            <div className="place-row">
              {setup.house.map((m, i) => (
                <figure
                  key={i}
                  className={`place-unit ${i === 0 ? 'champion' : ''}`}
                  style={rarityVars(m.def)}
                >
                  <RarityRibbon def={m.def} />
                  <UnitPortrait def={m.def} size={64} animate={false} />
                  <CarriedItems items={m.items} />
                  <figcaption>
                    <b>{db.units[m.def]?.name}</b>
                    <span>
                      {stars(db.units[m.def]?.stars ?? 1)} {i === 0 ? 'Champion, ' : ''}base power{' '}
                      {unitPower(ctx, m)}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        ) : (
          <p className="place-note">
            The house fields {n}. You need {n} units to step in: nobody brawls one on one.
          </p>
        )}
      </>
    );
    actions = (
      <>
        <button className="btn primary" disabled={ours.length !== n} onClick={() => choose('play')}>
          Step into the ring
        </button>
        {leaveBtn}
      </>
    );
  }

  const panel = st.stage === 'playing';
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
          {st.stage === 'intro' && <p className="event-text">{game.rules}</p>}
        </header>
        {body}
        {actions && <div className="minigame-actions">{actions}</div>}
      </div>
    </div>
  );
}

type Cfg = GameCtx['config']['places']['minigame'];

/** What a panel game pays, in a line for its intro (spec 0059 step 6). */
function panelReward(ph: MinigamePhase, cfg: Cfg): string {
  const list = (g: readonly number[]): string => `${g.slice(0, -1).join(', ')} or ${g[g.length - 1]}`;
  switch (ph.game) {
    case 'archery':
      return `Pays ${list(cfg.archery.gold)} gold for 0 to ${cfg.archery.shots} hits.`;
    case 'bones':
      return `Pays the pot, up to ${cfg.maxGold} gold.`;
    case 'memory':
      return `Pays ${cfg.memory.goldPerPair} gold a pair. Find all ${cfg.memory.pairs} and a copy of one joins you.`;
    case 'shell':
      return `Cash out for ${list(cfg.shell.gold)} gold after rounds 1 to ${cfg.shell.gold.length}. A wrong cup loses it all.`;
    case 'arrows':
      return `Pays ${cfg.arrows.base} gold, less 1 for every arrow that gets through.`;
    case 'catapult':
      return `Pays ${list(cfg.catapult.gold)} gold for 0 to ${cfg.catapult.shots} hits; all ${cfg.catapult.shots} add a component.`;
    case 'bridge':
      return 'Cross and take a combined item. Fall and take nothing.';
    default:
      return '';
  }
}

/** How a panel game ended, in a line; null for the warband games. */
function panelVerdict(ph: MinigamePhase, cap: number): string | null {
  const st = ph.state;
  switch (ph.game) {
    case 'archery':
    case 'catapult':
      return `${st.score ?? 0} hit${st.score === 1 ? '' : 's'}.`;
    case 'arrows':
      return `${st.score ?? 0} arrow${st.score === 1 ? '' : 's'} got through.`;
    case 'memory':
      return `${st.score ?? 0} pair${st.score === 1 ? '' : 's'} found.`;
    case 'bridge':
      return st.score ? 'You reach the far side.' : 'You fall short. It cost you no health.';
    case 'bones':
      return st.outcome === 'lost'
        ? 'A skull. The pot is lost.'
        : (st.pot ?? 0) >= cap
          ? 'The pot is full.'
          : 'You take the pot.';
    case 'shell':
      return st.outcome === 'lost'
        ? 'Wrong cup. The coin was elsewhere.'
        : st.outcome === 'won'
          ? 'Every round won.'
          : 'You cash out.';
    default:
      return null;
  }
}
