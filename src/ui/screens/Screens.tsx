import { useState, type CSSProperties } from 'react';
import { startFight } from '../fightHandoff';
import {
  benchUnits,
  canAcquire,
  teamTraits,
  traitsOf,
  currentAct,
  sellValue,
  type ItemId,
  type PlayerAction,
  type Slot,
  type UnitId,
} from '../../core';
import { BoardEditor } from '../components/BoardEditor';
import { Gold, Icon } from '../components/Icon';
import { ItemIcon, ItemTooltip, RecruitCard, UnitPortrait, type RecruitTrait } from '../components/info';
import { Tip } from '../components/Tip';
import { tierColors } from '../theme';
import { useGame } from '../store';

/** Hint shown on offers that would evolve. */
function mergeNote(def: UnitId): string | null {
  const { run, ctx } = useGame.getState();
  if (!run) return null;
  const copies = run.units.filter((u) => u.def === def).length;
  const need = ctx.config.units.mergeCount;
  if (copies + 1 >= need && (ctx.content.db.units[def]?.evolvesInto.length ?? 0) > 0) return 'Evolves now!';
  if (copies > 0) return `You have ${copies}/${need}`;
  return null;
}

/** Copies of a unit you already own, on the line and the bench. */
function ownedCopies(def: UnitId): number {
  const run = useGame.getState().run;
  return run ? run.units.filter((u) => u.def === def).length : 0;
}

/**
 * A recruit's faction and class with their progress on your line (spec 0057): distinct units of
 * each trait on the board, against its next threshold.
 */
function recruitTraits(def: UnitId): RecruitTrait[] {
  const { run, ctx } = useGame.getState();
  const d = ctx.content.db.units[def];
  if (!run || !d) return [];
  const line = run.units.filter((u) => u.slot.kind === 'board').map((u) => u.def);
  const counts = teamTraits(ctx.content, line);
  const adds = !line.includes(def);
  return traitsOf(d).map((id) => {
    const count = counts.find((t) => t.trait === id)?.count ?? 0;
    const ths = ctx.content.db.traits[id]?.thresholds ?? [];
    const next = ths.find((th) => th.count > count)?.count ?? ths[ths.length - 1]?.count ?? count;
    return { id, count, next, adds };
  });
}

export function PrepareScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'prepare') return null;
  const node = run.map.nodes[run.phase.node];
  const kind = node?.type === 'boss' ? 'boss' : node?.type === 'elite' ? 'elite' : 'normal';
  const only = run.phase.only;
  const label =
    kind === 'boss'
      ? 'Boss battle'
      : kind === 'elite'
        ? 'Elite battle'
        : only
          ? 'The puzzle board'
          : 'Battle';
  // A puzzle board (spec 0059 step 5): no recruits, and only its chosen units fight.
  const row = only ? null : run.recruitRow;
  const rerollCost = ctx.config.economy.recruit.rerollCost;
  const benchBlocked =
    row !== null && row.offers.some((o) => !o.sold && o.cost <= run.gold && !canAcquire(ctx, run, o.id));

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
            evolves={mergeNote(o.id)?.startsWith('Evolves') ?? false}
            traits={recruitTraits(o.id)}
            sold={o.sold}
            short={!o.sold && o.cost > run.gold}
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
            {node?.type === 'boss' && ctx.config.run.loss.boss === 'endRun' && (
              <span className="pc-warn">Losing to the boss ends the run</span>
            )}
            {benchBlocked && <SellInline />}
            {only && (
              <span className="pc-warn">
                Only these fight:{' '}
                {only
                  .map((uid) => run.units.find((u) => u.uid === uid))
                  .map((u) => (u ? ctx.content.db.units[u.def]?.name : null))
                  .filter(Boolean)
                  .join(', ')}
              </span>
            )}
          </>
        }
        action={
          <button className="btn primary pc-fight" onClick={startFight}>
            <Icon name="swords" size={20} /> Fight <kbd>Enter</kbd>
          </button>
        }
        keys={
          <>
            <div className="key-row">
              <kbd>Enter</kbd> <span>Fight</span>
            </div>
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
    </>
  );
}

function SellInline() {
  const { ctx, run, dispatch } = useGame();
  if (!run) return null;
  const bench = benchUnits(run);
  return (
    <div className="sell-inline plate">
      <div className="warn">Your bench is full. Sell a unit to make room:</div>
      <div className="row wrap center">
        {bench.map((u) => (
          <button
            key={u.uid}
            className="btn sell-btn"
            onClick={() => dispatch({ type: 'sellUnit', uid: u.uid })}
          >
            <UnitPortrait def={u.def} size={40} /> {ctx.content.db.units[u.def]?.name}
            <Gold amount={`+${sellValue(ctx, u.def)}`} size={16} />
          </button>
        ))}
      </div>
    </div>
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

function ItemOffer({
  id,
  onClick,
  price,
  disabled,
  sold,
  index = 0,
}: {
  id: ItemId;
  onClick: () => void;
  price?: number;
  disabled?: boolean;
  sold?: boolean;
  index?: number;
}) {
  const { ctx } = useGame();
  const it = ctx.content.db.items[id];
  return (
    <Tip content={<ItemTooltip id={id} />}>
      <button
        className={`item-card t${it?.tier ?? 1} ${sold ? 'spent' : ''}`}
        onClick={onClick}
        disabled={disabled}
        style={{ '--i': index } as CSSProperties}
      >
        <span className="ic-setting">
          <ItemIcon id={id} size={84} tip={false} />
        </span>
        <span className="card-name">{it?.name}</span>
        <span className="ic-kind">{(it?.tier ?? 1) === 1 ? 'Component' : `Tier ${it?.tier}`}</span>
        {price !== undefined && (
          <span className="card-footer">
            <span className="price">
              <Gold amount={price} size={18} />
            </span>
          </span>
        )}
        {sold && <span className="uc-stamp">Sold</span>}
      </button>
    </Tip>
  );
}

export function TreasureScreen() {
  const { run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'treasure') return null;
  return (
    <div className="screen center treasure-screen">
      <header className="hero-head">
        <h1>Treasure</h1>
        <p className="lede flavor">A cache left by an earlier warband. Take one.</p>
      </header>
      <div className="offers treasure-offers">
        {run.phase.items.map((id, i) => (
          <ItemOffer key={id} id={id} index={i} onClick={() => dispatch({ type: 'pickItem', index: i })} />
        ))}
      </div>
      <button className="btn" onClick={() => dispatch({ type: 'leaveNode' })}>
        Leave it
      </button>
    </div>
  );
}

/**
 * A component on sale in the shop's recruit band: shaped like a recruit card (spec 0056), with the
 * item on its tier colour, its name and price.
 */
function ShopItemCard({
  id,
  price,
  sold,
  short,
  disabled,
  onClick,
  index,
}: {
  id: ItemId;
  price: number;
  sold: boolean;
  short: boolean;
  disabled: boolean;
  onClick: () => void;
  index: number;
}) {
  const { ctx } = useGame();
  const it = ctx.content.db.items[id];
  const tier = it?.tier ?? 1;
  const kind = tier === 1 ? 'Component' : `Tier ${tier}`;
  return (
    <Tip content={<ItemTooltip id={id} />}>
      <button
        className={`recruit-card shop-item ${sold ? 'spent' : ''}`}
        onClick={onClick}
        disabled={disabled}
        style={{ '--rc': tierColors[tier - 1] ?? tierColors[0] ?? '#9c9282', '--i': index } as CSSProperties}
        aria-label={`${it?.name ?? id}, ${kind}, ${price} gold${sold ? '. Bought' : ''}`}
      >
        <span className="rc-stage">
          <ItemIcon id={id} size={72} tip={false} />
          <span className={`rc-cost ${short ? 'short' : ''}`}>
            {sold ? 'Bought' : <Gold amount={price} size={15} />}
          </span>
        </span>
        <span className="rc-name">{it?.name}</span>
        <span className="rc-kind">{kind}</span>
      </button>
    </Tip>
  );
}

/**
 * The shop: laid out like the battle prep screen (spec 0057, option D). The wares sit in the same
 * band at the top centre as the recruits, units as recruit cards and components beside them, with
 * Reroll at the end; Leave sits in the corner.
 */
export function ShopScreen() {
  const { ctx, run, dispatch } = useGame();

  if (!run || run.phase.kind !== 'shop') return null;
  const ph = run.phase;
  const node = run.map.nodes[ph.node];
  const rerollCost = ctx.config.shop.rerollCost;

  const rail = [
    ...ph.offers.map((o, i) =>
      o.kind === 'unit' ? (
        <RecruitCard
          key={`${o.id}-${i}`}
          def={o.id}
          index={i}
          cost={o.price}
          owned={ownedCopies(o.id)}
          evolves={mergeNote(o.id)?.startsWith('Evolves') ?? false}
          traits={recruitTraits(o.id)}
          sold={o.sold}
          short={!o.sold && o.price > run.gold}
          disabled={o.sold || run.gold < o.price || !canAcquire(ctx, run, o.id)}
          onClick={() => dispatch({ type: 'shopBuy', index: i })}
          drag={`offer:${i}`}
        />
      ) : (
        <ShopItemCard
          key={`${o.id}-${i}`}
          id={o.id}
          index={i}
          price={o.price}
          sold={o.sold}
          short={!o.sold && o.price > run.gold}
          disabled={o.sold || run.gold < o.price}
          onClick={() => dispatch({ type: 'shopBuy', index: i })}
        />
      ),
    ),
    <button
      key="reroll"
      className="rail-big rail-reroll"
      disabled={run.gold < rerollCost}
      aria-label={`Reroll for ${rerollCost} gold`}
      onClick={() => dispatch({ type: 'shopReroll' })}
    >
      <Icon name="reroll" size={28} />
      <span>Reroll</span>
      <span className="rr-cost">
        <Gold amount={rerollCost} size={14} />
      </span>
    </button>,
  ];

  return (
    <BoardEditor
      variant="full"
      title={
        <div className="battle-title">
          <span className="bt-kind">Shop</span>
          <span className="bt-floor">Floor {node?.floor}</span>
        </div>
      }
      rail={rail}
      onOfferDrop={(index, slot) => buyAt({ type: 'shopBuy', index }, slot)}
      action={
        <button className="btn primary" onClick={() => dispatch({ type: 'leaveNode' })}>
          Leave
        </button>
      }
      keys={
        <>
          <div className="key-row">
            <kbd>Click</kbd>{' '}
            <span>A unit joins your line (the bench once it is full); a component goes to your items</span>
          </div>
          <div className="key-row">
            <kbd>Drag</kbd> <span>A unit straight to a spot</span>
          </div>
        </>
      }
    />
  );
}

/** An act's boss is down and another act follows (spec 0014). */
export function ActClearedScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'actCleared') return null;
  const done = ctx.content.db.acts[run.phase.act];
  const next = ctx.content.db.acts[run.phase.act + 1];
  return (
    <div className="screen center rest-screen act-cleared-screen">
      <header className="hero-head">
        <h1>{done?.name ?? 'The act'} conquered</h1>
        <p className="lede flavor">
          The road goes on. Your warband, its gear, your gold and your health march with you into{' '}
          {next?.name ?? 'the next act'}.
        </p>
      </header>
      <button className="btn primary" onClick={() => dispatch({ type: 'leaveNode' })}>
        March on
      </button>
    </div>
  );
}

export function RestScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'rest') return null;
  const full = run.health >= ctx.config.run.health;
  const b = ctx.config.rest.boardBoostPct;
  const board = run.units.filter((u) => u.slot.kind === 'board');
  return (
    <div className="screen center rest-screen">
      <div className="campfire" aria-hidden="true" />
      <header className="hero-head">
        <h1>Rest site</h1>
        <p className="lede flavor">The fire is warm. Choose how to spend the night.</p>
      </header>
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
            Units on your board permanently gain +{b.maxHp}% health and +{b.attackDamage}% attack damage.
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
      <p className="dim small">Rearrange who is on the board from the Warband button after resting.</p>
    </div>
  );
}

export function SummaryScreen() {
  const { ctx, run, toTitle, startNew } = useGame();
  const [copied, setCopied] = useState(false);
  if (!run || run.phase.kind !== 'ended') return null;
  const won = run.phase.outcome === 'victory';
  const act = currentAct(ctx, run);
  const floor = run.map.nodes[run.path[run.path.length - 1] ?? '']?.floor ?? 0;
  return (
    <div className={`screen center summary-screen ${won ? 'won' : 'lost'}`}>
      <header className="result-banner">
        <h1 className={won ? 'win' : 'loss'}>{won ? `${act.name} conquered` : 'The march ends'}</h1>
      </header>
      <dl className="ledger plate ornate">
        <div>
          <dt>Floor reached</dt>
          <dd>
            {floor}/{ctx.content.db.acts.reduce((n, a) => n + a.map.floors, 0)}
          </dd>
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
        <button className="btn primary big" onClick={() => startNew()}>
          New run
        </button>
        <button className="btn" onClick={() => startNew(run.seed)}>
          Replay this seed
        </button>
        <button className="btn" onClick={toTitle}>
          Title
        </button>
      </div>
    </div>
  );
}
