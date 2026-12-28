import { useState } from 'react';
import {
  trialText,
  dailyScore,
  canAcquire,
  copiesToEvolve,
  hoardAtStake,
  reachableTraits,
  teamTraits,
  traitsOf,
  currentAct,
  mustYield,
  type EventChoice,
  type PlayerAction,
  type RunState,
  type Slot,
  type UnitId,
} from '../../core';
import { BoardEditor } from '../components/BoardEditor';
import { GodNotice } from '../components/GodNotice';
import { ChoiceHand } from '../components/ChoiceHand';
import { FightFlag } from '../components/FightFlag';
import { FightEventChip, FightEventDialog } from '../components/FightEventDialog';
import { Gold, Icon } from '../components/Icon';
import { ItemIcon, RecruitCard, UnitPortrait, type RecruitTrait } from '../components/info';
import { MapDialog } from '../components/MapDialog';
import { placeFightLabel, SIEGE_FIGHTS } from '../format';
import { dayName } from '../dailyScores';
import { getPlatform } from '../../platform';
import { useGame } from '../store';
import { tierNames } from '../theme';
import { lineOf } from '../hoverLine';

/** Hint shown on offers that would evolve. */
function mergeNote(def: UnitId): string | null {
  const { run, ctx } = useGame.getState();
  if (!run) return null;
  const copies = run.units.filter((u) => u.def === def).length;
  const need = copiesToEvolve(ctx, def);
  if (copies + 1 >= need && (ctx.content.db.units[def]?.evolvesInto.length ?? 0) > 0) return 'Evolves now!';
  if (copies > 0) return `You have ${copies}/${need}`;
  return null;
}

/** Copies of a unit you already own, on the line and the bench. */
function ownedCopies(def: UnitId): number {
  const run = useGame.getState().run;
  return run ? run.units.filter((u) => u.def === def).length : 0;
}

/** Your units (line and bench) of the same evolution line as `def`, itself included. */
function lineCopies(def: UnitId): number {
  const { run, ctx } = useGame.getState();
  if (!run) return 0;
  const line = lineOf(ctx.content, def);
  return run.units.filter((u) => line.has(u.def)).length;
}

/**
 * A recruit's faction and class with their progress on your line (spec 0057): distinct lines of
 * each trait on the board, against its next threshold.
 */
function recruitTraits(def: UnitId): RecruitTrait[] {
  const { run, ctx } = useGame.getState();
  const d = ctx.content.db.units[def];
  if (!run || !d) return [];
  const line = run.units.filter((u) => u.slot.kind === 'board').map((u) => u.def);
  const counts = teamTraits(ctx.content, line, ctx.warlord?.traits);
  // Bonuses count lines (spec 0032): a recruit adds one only when no unit of its line is on the board.
  const root = (id: UnitId): UnitId => ctx.content.lineRoot.get(id) ?? id;
  const adds = !line.some((id) => root(id) === root(def));
  const reachable = reachableTraits(ctx, run);
  return traitsOf(d).map((id) => {
    const count = counts.find((t) => t.trait === id)?.count ?? 0;
    const all = ctx.content.db.traits[id]?.thresholds ?? [];
    // Only the tiers this run can reach; with none, the first one still says what the trait asks for.
    const open = all.filter((th) => th.count <= (reachable.get(id) ?? 0));
    const ths = open.length ? open : all.slice(0, 1);
    const next = ths.find((th) => th.count > count)?.count ?? ths[ths.length - 1]?.count ?? count;
    return { id, count, next, adds };
  });
}

export function PrepareScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'prepare') return null;
  const node = run.map.nodes[run.phase.node];
  const kind = node?.type === 'boss' ? 'boss' : node?.type === 'elite' ? 'elite' : 'normal';
  const label = run.phase.siege
    ? `Siege: ${SIEGE_FIGHTS.wall.name.toLowerCase()}`
    : (placeFightLabel(run.phase.context) ??
      (kind === 'boss' ? 'Boss battle' : kind === 'elite' ? 'Elite battle' : 'Battle'));
  const row = run.recruitRow;
  const rerollCost = ctx.config.economy.recruit.rerollCost;

  // The recruit rail (specs 0037, 0057): Lock, the five recruits and Reroll along the board's edge,
  // mirroring the bench. Always shown while there is a row.
  const rail = row
    ? [
        <button
          key="lock"
          className="rail-big rail-lock"
          aria-pressed={row.locked}
          aria-label={
            row.locked
              ? 'Locked: the next battle offers this same row. Unlock'
              : 'Lock this row for the next battle'
          }
          title={
            row.locked
              ? 'Locked: the next battle offers this same row'
              : 'Lock: keep this row for the next battle'
          }
          onClick={() => dispatch({ type: 'recruitLock' })}
        >
          <Icon name={row.locked ? 'lock' : 'unlock'} size={26} />
          {row.locked ? 'Locked' : 'Lock'}
        </button>,
        ...row.offers.map((o, i) => (
          <RecruitCard
            key={`${o.id}-${i}`}
            def={o.id}
            index={i}
            cost={o.cost}
            owned={ownedCopies(o.id)}
            inLine={lineCopies(o.id)}
            evolves={mergeNote(o.id)?.startsWith('Evolves') ?? false}
            traits={recruitTraits(o.id)}
            sold={o.sold}
            short={!o.sold && o.cost > run.gold}
            need={o.cost - run.gold}
            disabled={o.sold || o.cost > run.gold || !canAcquire(ctx, run, o.id)}
            onClick={() => dispatch({ type: 'recruitBuy', index: i })}
            drag={`offer:${i}`}
          />
        )),
        <button
          key="reroll"
          className="rail-big rail-reroll"
          disabled={run.gold < rerollCost}
          aria-label={`Reroll for ${rerollCost} gold`}
          onClick={() => dispatch({ type: 'recruitReroll' })}
        >
          <Icon name="reroll" size={28} />
          <span>Reroll</span>
          <span className="rr-cost">
            <Gold amount={rerollCost} size={14} />
          </span>
        </button>,
      ]
    : undefined;

  // Laid out like the fight itself: the board fills the window, everything else floats over it.
  return (
    <>
      <GodNotice />
      <BoardEditor
        variant="full"
        enemy={run.phase.enemy}
        title={
          <div className={`battle-title ${kind}`}>
            <span className="bt-kind">{label}</span>
            <span className="bt-floor">Floor {node?.floor}</span>
          </div>
        }
        {...(rail ? { rail } : {})}
        onOfferDrop={(index, slot) => buyAt({ type: 'recruitBuy', index }, slot)}
        notice={
          <>
            {run.phase.fightEvent && <FightEventChip ev={run.phase.fightEvent} />}
            {node?.type === 'boss' && ctx.config.run.loss.boss === 'endRun' && (
              <span className="pc-warn">Losing to the boss ends the run</span>
            )}
            {mustYield(run) && (
              <span className="pc-warn">No units and no gold to hire one: Fight gives up this battle</span>
            )}
            {run.path.length > 0 && hoardAtStake(run, run.path[run.path.length - 1]!) && (
              <span className="pc-warn">Lose this fight and the hoard at the end of this detour is gone</span>
            )}
          </>
        }
        action={<FightFlag />}
        keys={
          <>
            {row && (
              <div className="key-row">
                <kbd>Click</kbd> <span>A recruit joins your line (the bench once it is full)</span>
              </div>
            )}
            {row && (
              <div className="key-row">
                <kbd>Drag</kbd> <span>A recruit straight to a spot</span>
              </div>
            )}
          </>
        }
      />
      <FightEventDialog />
    </>
  );
}

/**
 * Buy an offer and put the new unit on `slot` (an offer card dragged onto the board or bench), or
 * leave it where the buy put it, the bench, for `null`. When the copy evolved on arrival, the
 * evolved unit is moved.
 */
function buyAt(action: PlayerAction, slot: Slot | null): void {
  const g = useGame.getState();
  if (!g.run) return;
  const before = new Set(g.run.units.map((u) => u.uid));
  if (!g.dispatch(action) || !slot) return;
  const after = useGame.getState().run;
  if (!after || after.evolution) return;
  const fresh = after.units.find((u) => !before.has(u.uid));
  if (!fresh) return;
  const same =
    slot.kind === 'bench'
      ? fresh.slot.kind === 'bench' && fresh.slot.index === slot.index
      : fresh.slot.kind === 'board' && fresh.slot.x === slot.x && fresh.slot.y === slot.y;
  if (!same) g.dispatch({ type: 'moveUnit', uid: fresh.uid, to: slot });
}

/** An item as a choice card. No title (2026-12-09): the card's "You get" box names the item in full. */
const itemChoice = (id: string): EventChoice => ({
  label: '',
  result: '',
  outcomes: [{ kind: 'item' as const, item: id }],
  reward: { item: id },
});

/** An elite is beaten (spec 0161): take one of the things it carried. */
export function SpoilsScreen() {
  const { run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'spoils') return null;
  return (
    <MapDialog
      title="Spoils of the elite"
      lede="Their packs lie open on the field. Take one thing before you march on."
      className="treasure-dialog"
    >
      <ChoiceHand
        choices={run.phase.items.map(itemChoice)}
        blocked={() => null}
        onPlay={(index) => dispatch({ type: 'pickItem', index })}
        onWalkAway={() => undefined}
      />
    </MapDialog>
  );
}

export function TreasureScreen() {
  const { run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'treasure') return null;
  const { rarity, items, gold } = run.phase;
  const name = tierNames[rarity - 1] ?? 'Common';
  // Design pick L (2026-12-09): the chest's items and gold as event choice cards, under a band whose
  // dots show its rarity.
  const choices: EventChoice[] = [
    ...items.map(itemChoice),
    {
      label: '',
      result: '',
      outcomes: [{ kind: 'gold' as const, amount: gold }],
      reward: { gold },
    },
  ];
  return (
    <MapDialog
      banner={
        <div className={`chest-band chest-t${rarity}`}>
          <span className="chest-pips" role="img" aria-label={`${name}: rarity ${rarity} of 4`}>
            {[1, 2, 3, 4].map((k) => (
              <i key={k} className={k <= rarity ? 'on' : ''} />
            ))}
          </span>
        </div>
      }
      title={`${name} chest`}
      lede={`A cache left by an earlier warband. Take one ${name.toLowerCase()} item, or the gold.`}
      className={`treasure-dialog chest-t${rarity}`}
    >
      <ChoiceHand
        choices={choices}
        blocked={() => null}
        onPlay={(i) =>
          dispatch(i < items.length ? { type: 'pickItem', index: i } : { type: 'takeTreasureGold' })
        }
        onWalkAway={() => dispatch({ type: 'leaveNode' })}
      />
    </MapDialog>
  );
}

/** An act's boss is down and another act follows (spec 0014). */
export function ActClearedScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'actCleared') return null;
  const done = ctx.content.db.acts[run.phase.act];
  const next = ctx.content.db.acts[run.phase.act + 1];
  return (
    <MapDialog
      title={`${done?.name ?? 'The act'} conquered`}
      lede={`The road goes on. Your warband, its gear, your gold and your health march with you into ${next?.name ?? 'the next act'}.`}
      className="act-cleared-dialog"
    >
      <button className="btn primary" onClick={() => dispatch({ type: 'leaveNode' })}>
        March on
      </button>
    </MapDialog>
  );
}

export function RestScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'rest') return null;
  const full = run.health >= ctx.config.run.health;
  const b = ctx.config.rest.boardBoostPct;
  const board = run.units.filter((u) => u.slot.kind === 'board');
  return (
    <MapDialog
      title="Rest site"
      lede="The fire is warm. Choose how to spend the night."
      className="rest-dialog"
    >
      <div className="rest-choices">
        <button
          className="rest-choice"
          disabled={full}
          onClick={() => dispatch({ type: 'restChoose', choice: 'heal' })}
        >
          <Icon name="heart" size={56} className="rest-icon life" />
          <span className="rest-title">Tend wounds</span>
          <span className="rest-desc">
            Heal {ctx.config.rest.heal} health, up to {ctx.config.run.health}.
          </span>
          {full && <span className="choice-why">Already at full health</span>}
        </button>
        <button className="rest-choice" onClick={() => dispatch({ type: 'restChoose', choice: 'boost' })}>
          <Icon name="swords" size={56} className="rest-icon drill" />
          <span className="rest-title">Drill</span>
          <span className="rest-desc">
            Units on your board gain +{b.maxHp}% health and +{b.attackDamage}% attack damage for the next{' '}
            {ctx.config.run.blessingFights} fights.
          </span>
        </button>
      </div>
      <div className="ledge">
        <span className="ledge-label">On the board now</span>
        <div className="ledge-units">
          {board.map((u) => (
            <UnitPortrait key={u.uid} def={u.def} size={84} />
          ))}
        </div>
      </div>
      <p className="dim small">After resting, use the Warband button to change who is on the board.</p>
    </MapDialog>
  );
}

/** A daily run's score (spec 0164), how it adds up, and a line to send to a friend. */
function DailyResult({ run, day }: { run: RunState; day: string }) {
  const { ctx, dailyScores, dailyBest } = useGame();
  const [copied, setCopied] = useState(false);
  const { total, floor, lines } = dailyScore(ctx, run);
  const mine = dailyScores[day];
  const { version } = getPlatform();
  const share = [
    `Marchwright daily run, ${dayName(day)}: ${total} points`,
    `${ctx.warlord?.name ?? ''}, floor ${floor}, ${run.stats.battlesWon} battles won, try ${mine?.tries ?? 1}${version === null ? '' : `, version ${version}`}`,
  ].join('\n');
  return (
    <section className="daily-result plate" aria-label="Daily score">
      <h2>
        Daily run, {dayName(day)}: {total} points
      </h2>
      <p>{lines.map((l) => `${l.label}${l.count > 1 ? ` (${l.count})` : ''}: +${l.points}`).join(' · ')}</p>
      <p>{dailyBest ? 'Your best of the day.' : `Your best of the day is ${mine?.best ?? total}.`}</p>
      <button
        className="btn"
        onClick={() => {
          void navigator.clipboard?.writeText(share).then(() => setCopied(true));
        }}
      >
        {copied ? 'Copied' : 'Copy result'} <Icon name={copied ? 'check' : 'copy'} size={16} />
      </button>
    </section>
  );
}

export function SummaryScreen() {
  const { ctx, run, toTitle, startNew, startDaily, openedTrial: opened } = useGame();
  const daily = run?.daily;
  const [copied, setCopied] = useState(false);
  if (!run || run.phase.kind !== 'ended') return null;
  const won = run.phase.outcome === 'victory';
  const act = currentAct(ctx, run);
  const floor = run.map.nodes[run.path[run.path.length - 1] ?? '']?.floor ?? 0;
  return (
    <div className={`screen center summary-screen ${won ? 'won' : 'lost'}`}>
      <header className="result-banner">
        <h1 className={won ? 'win' : 'loss'}>{won ? `${act.name} conquered` : 'The march ends'}</h1>
        {opened !== null && (
          <p className="trial-opened">
            Trial {opened} is open: {ctx.config.trials[opened - 1]?.name}. {trialText(ctx, opened)}
          </p>
        )}
      </header>
      {daily !== undefined && <DailyResult run={run} day={daily} />}
      <dl className="ledger plate ornate">
        <div>
          <dt>Floor reached</dt>
          <dd>
            {floor}/{ctx.content.db.acts.reduce((n, a) => n + a.map.floors, 0)}
          </dd>
        </div>
        {ctx.warlord && (
          <div>
            <dt>Led by</dt>
            <dd>{ctx.warlord.name}</dd>
          </div>
        )}
        <div>
          <dt>Trial</dt>
          <dd>{run.trial ?? 0}</dd>
        </div>
        <div>
          <dt>Battles</dt>
          <dd>
            {run.stats.battlesWon} won · {run.stats.battlesLost} lost
          </dd>
        </div>
        <div>
          <dt>Health left</dt>
          <dd>{run.health}</dd>
        </div>
        <div>
          <dt>Gold</dt>
          <dd>
            <Gold amount={run.gold} size={20} />
          </dd>
        </div>
        <div>
          <dt>Items built</dt>
          <dd>{run.stats.itemsBuilt.length}</dd>
        </div>
        <div>
          <dt>Seed</dt>
          <dd>
            <button
              className="btn tiny"
              title="Copy seed"
              onClick={() => {
                void navigator.clipboard?.writeText(String(run.seed)).then(() => setCopied(true));
              }}
            >
              {run.seed} <Icon name={copied ? 'check' : 'copy'} size={16} />
            </button>
          </dd>
        </div>
      </dl>
      <h3 className="section-title">Final warband</h3>
      <div className="ledge summary-ledge">
        <div className="ledge-units">
          {run.units.map((u) => (
            <div key={u.uid} className="summary-unit">
              <UnitPortrait def={u.def} size={96} />
              <div className="summary-name">{ctx.content.db.units[u.def]?.name}</div>
              <div className="row">
                {u.items.map((i, k) => (
                  <ItemIcon key={k} id={i} size={24} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="row">
        {daily !== undefined ? (
          <button className="btn primary big" onClick={() => startDaily(daily)}>
            Try again
          </button>
        ) : (
          <>
            <button className="btn primary big" onClick={() => startNew()}>
              New run
            </button>
            <button className="btn" onClick={() => startNew(run.seed, run.trial ?? 0)}>
              Replay this seed
            </button>
          </>
        )}
        <button className="btn" onClick={toTitle}>
          Title
        </button>
      </div>
    </div>
  );
}
