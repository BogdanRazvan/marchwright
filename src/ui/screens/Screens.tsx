import { useEffect, useRef, useState } from 'react';
import {
  benchUnits,
  canAcquire,
  currentAct,
  sellValue,
  type ItemId,
  type PlayerAction,
  type Slot,
  type UnitId,
} from '../../core';
import { BoardEditor } from '../components/BoardEditor';
import { Gold, Icon } from '../components/Icon';
import { ItemIcon, ItemTooltip, UnitCard, UnitPortrait } from '../components/info';
import { Tip } from '../components/Tip';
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

export function DraftScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'draft') return null;
  const ph = run.phase;
  return (
    <div className="screen center draft-screen">
      <header className="hero-head">
        <h1>Muster your warband</h1>
        <p className="lede">Pick {ctx.config.run.draftRounds} starting units, one at a time.</p>
        <div className="steps" aria-label={`Round ${ph.round + 1} of ${ctx.config.run.draftRounds}`}>
          {Array.from({ length: ctx.config.run.draftRounds }, (_, i) => (
            <i key={i} className={i < ph.round ? 'done' : i === ph.round ? 'cur' : ''} />
          ))}
          <span>
            Round {ph.round + 1} of {ctx.config.run.draftRounds}
          </span>
        </div>
      </header>
      <div className="offers" key={ph.round}>
        {ph.offer.map((id, i) => (
          <UnitCard
            key={id}
            def={id}
            index={i}
            note={mergeNote(id)}
            onClick={() => dispatch({ type: 'draftPick', index: i })}
          />
        ))}
      </div>
      <div className="ledge">
        <span className="ledge-label">Your warband</span>
        <div className="ledge-units">
          {Array.from({ length: ctx.config.run.draftRounds }, (_, i) => {
            const u = run.units[i];
            return (
              <span key={i} className={`ledge-slot ${u ? 'filled' : ''}`}>
                {u && <UnitPortrait def={u.def} size={84} />}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PrepareScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'prepare') return null;
  const node = run.map.nodes[run.phase.node];
  const kind = node?.type === 'boss' ? 'boss' : node?.type === 'elite' ? 'elite' : 'normal';
  const label = kind === 'boss' ? 'Boss battle' : kind === 'elite' ? 'Elite battle' : 'Battle';
  // Laid out like the fight itself: the board fills the window, everything else floats over it.
  return (
    <BoardEditor
      variant="full"
      enemy={run.phase.enemy}
      title={
        <div className={`battle-title ${kind}`}>
          <span className="bt-kind">{label}</span>
          <span className="bt-floor">Floor {node?.floor}</span>
        </div>
      }
      notice={
        node?.type === 'boss' && ctx.config.run.loss.boss === 'endRun' ? (
          <span className="pc-warn">Losing to the boss ends the run</span>
        ) : null
      }
      action={
        <button className="btn primary pc-fight" onClick={() => dispatch({ type: 'startBattle' })}>
          <Icon name="swords" size={20} /> Fight <kbd>Enter</kbd>
        </button>
      }
      keys={
        <>
          <div className="key-row">
            <kbd>Enter</kbd> <span>Fight</span>
          </div>
        </>
      }
    />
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
 * Buy an offer and put the new unit on `slot` (an offer card dragged onto the board or bench). The
 * buy puts it on the bench first; when the copy evolved on arrival, the evolved unit is moved.
 */
function buyAt(action: PlayerAction, slot: Slot): void {
  const g = useGame.getState();
  if (!g.run) return;
  const before = new Set(g.run.units.map((u) => u.uid));
  if (!g.dispatch(action)) return;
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

/**
 * The offers dialog floating over the board (shop, battle result): open at first, S toggles it and
 * Esc closes it once nothing is picked up.
 */
function useOffersDialog() {
  const [open, setOpen] = useState(true);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLInputElement) return;
      const g = useGame.getState();
      if (g.overlay || g.pendingFuse) return;
      if (e.key.toLowerCase() === 's') setOpen((o) => !o);
      // Esc first puts down whatever is picked up (the app's own key handler); only then does it
      // close the dialog. Capture phase, so this sees the selection before that handler clears it.
      else if (e.key === 'Escape' && !g.selection) setOpen(false);
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, []);
  const close = (): void => {
    setOpen(false);
    toggle.current?.focus();
  };
  const button = (shown: string, hidden: string) => (
    <button
      ref={toggle}
      className={`btn sc-toggle ${open ? 'on' : ''}`}
      aria-expanded={open}
      onClick={() => setOpen((o) => !o)}
    >
      {open ? shown : hidden} <kbd>S</kbd>
    </button>
  );
  return { open, setOpen, close, button };
}

export function RewardScreen() {
  const { ctx, run, dispatch } = useGame();
  const offers = useOffersDialog();
  if (!run || run.phase.kind !== 'reward') return null;
  const ph = run.phase;
  const rc = ph.recruit;
  const node = run.map.nodes[ph.node];
  const rerollCost = ctx.config.economy.recruit.rerollCost;
  const benchBlocked =
    rc !== null && rc.offers.some((o) => !o.sold && o.cost <= rc.points && !canAcquire(ctx, run, o.id));
  const hasOffers = rc !== null || ph.items.length > 0;

  const dialog = offers.open && hasOffers && (
    <section className="shop-dialog reward-dialog plate" role="dialog" aria-labelledby="reward-dialog-title">
      <header className="sd-head">
        <h2 id="reward-dialog-title" className={`sd-title ${ph.won ? 'win' : 'loss'}`}>
          {ph.won ? 'Victory' : 'Defeat'}
        </h2>
        <span className="sd-note">
          {ph.won ? (
            <>
              The field is yours. <Gold amount={`+${ph.gold}`} size={18} />
            </>
          ) : (
            `You lost a life (${run.lives} left)${ctx.config.run.loss.goldOnLoss ? '' : ' and earned no gold'}. The march goes on.`
          )}
        </span>
        <button className="sd-close" onClick={offers.close} aria-label="Hide the offers" title="Hide (S)">
          <Icon name="close" size={22} />
        </button>
      </header>
      {ph.items.length > 0 && (
        <section className="reward-section">
          <h3 className="section-title">Choose a component</h3>
          <div className="offers">
            {ph.items.map((id, i) => (
              <ItemOffer
                key={id}
                id={id}
                index={i}
                onClick={() => dispatch({ type: 'pickItem', index: i })}
              />
            ))}
          </div>
        </section>
      )}
      {rc && (
        <section className="reward-section">
          <div className="recruit-head">
            <h3 className="section-title">Recruit</h3>
            <span className="recruit-points" title="Recruit points: this round only">
              {Array.from({ length: Math.max(rc.points, 0) }, (_, i) => (
                <Icon key={i} name="token" size={22} />
              ))}
              <b>{rc.points}</b> point{rc.points === 1 ? '' : 's'}
            </span>
            <span className="dim small">
              Click a unit to send it to your bench, or drag it to a spot. Unspent points are lost when you
              continue.
            </span>
          </div>
          <div className="offers shop-offers" key={rc.offers.map((o) => o.id).join()}>
            {rc.offers.map((o, i) => (
              <UnitCard
                key={`${o.id}-${i}`}
                def={o.id}
                index={i}
                compact
                note={o.sold ? null : mergeNote(o.id)}
                stamp={o.sold ? 'Recruited' : null}
                disabled={o.sold || o.cost > rc.points || !canAcquire(ctx, run, o.id)}
                onClick={() => dispatch({ type: 'recruitBuy', index: i })}
                drag={`offer:${i}`}
                footer={
                  <span className={`price ${!o.sold && o.cost > rc.points ? 'short' : ''}`}>
                    <Icon name="token" size={18} /> {o.cost} pt
                  </span>
                }
              />
            ))}
          </div>
          {benchBlocked && <SellInline />}
        </section>
      )}
    </section>
  );

  return (
    <BoardEditor
      variant="full"
      title={
        <div className={`battle-title ${ph.won ? 'win' : 'loss'}`}>
          <span className="bt-kind">{ph.won ? 'Victory' : 'Defeat'}</span>
          <span className="bt-floor">Floor {node?.floor}</span>
        </div>
      }
      panel={dialog}
      boardBelowPanel
      onOfferDrop={(index, slot) => buyAt({ type: 'recruitBuy', index }, slot)}
      action={
        <>
          {hasOffers && offers.button('Hide offers', 'Show offers')}
          {rc && (
            <button
              className="btn"
              disabled={rc.points < rerollCost}
              onClick={() => {
                dispatch({ type: 'recruitReroll' });
                offers.setOpen(true);
              }}
            >
              <Icon name="reroll" size={18} /> Reroll ({rerollCost} pt)
            </button>
          )}
          <button className="btn primary" onClick={() => dispatch({ type: 'leaveNode' })}>
            {rc && rc.points > 0 ? `Continue (forfeit ${rc.points} pt)` : 'Continue'}
          </button>
        </>
      }
      keys={
        hasOffers ? (
          <div className="key-row">
            <kbd>S</kbd> <span>Show or hide the offers</span>
          </div>
        ) : null
      }
    />
  );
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
        style={{ '--i': index } as React.CSSProperties}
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
 * The shop: the board fills the window like before a fight, and the offers sit in a dialog
 * floating over the top of it. The dialog opens with the shop; S (or the Shop button) closes and
 * reopens it, so you can see the whole board while you arrange what you bought.
 */
export function ShopScreen() {
  const { ctx, run, dispatch } = useGame();
  const wares = useOffersDialog();

  if (!run || run.phase.kind !== 'shop') return null;
  const ph = run.phase;
  const node = run.map.nodes[ph.node];
  const rerollCost = ctx.config.shop.rerollCost;

  const dialog = wares.open && (
    <section className="shop-dialog plate" role="dialog" aria-labelledby="shop-dialog-title">
      <header className="sd-head">
        <h2 id="shop-dialog-title" className="sd-title">
          Wares
        </h2>
        <span className="sd-note">
          Units you buy wait on your bench, or drag one to a spot; components go to your items.
        </span>
        <button className="sd-close" onClick={wares.close} aria-label="Close the shop" title="Close (S)">
          <Icon name="close" size={22} />
        </button>
      </header>
      <div className="offers shop-offers" key={ph.offers.map((o) => o.id).join()}>
        {ph.offers.map((o, i) =>
          o.kind === 'unit' ? (
            <UnitCard
              key={i}
              def={o.id}
              index={i}
              compact
              note={o.sold ? null : mergeNote(o.id)}
              stamp={o.sold ? 'Sold' : null}
              disabled={o.sold || run.gold < o.price || !canAcquire(ctx, run, o.id)}
              onClick={() => dispatch({ type: 'shopBuy', index: i })}
              drag={`offer:${i}`}
              footer={
                <span className={`price ${!o.sold && run.gold < o.price ? 'short' : ''}`}>
                  <Gold amount={o.price} size={18} />
                </span>
              }
            />
          ) : (
            <ItemOffer
              key={i}
              id={o.id}
              index={i}
              price={o.price}
              sold={o.sold}
              disabled={o.sold || run.gold < o.price}
              onClick={() => dispatch({ type: 'shopBuy', index: i })}
            />
          ),
        )}
      </div>
    </section>
  );

  return (
    <BoardEditor
      variant="full"
      title={
        <div className="battle-title">
          <span className="bt-kind">Shop</span>
          <span className="bt-floor">Floor {node?.floor}</span>
        </div>
      }
      panel={dialog}
      onOfferDrop={(index, slot) => buyAt({ type: 'shopBuy', index }, slot)}
      action={
        <>
          {wares.button('Hide wares', 'Show wares')}
          <button
            className="btn"
            disabled={run.gold < rerollCost}
            onClick={() => {
              dispatch({ type: 'shopReroll' });
              wares.setOpen(true);
            }}
          >
            <Icon name="reroll" size={18} /> Reroll <Gold amount={rerollCost} size={16} />
          </button>
          <button className="btn primary" onClick={() => dispatch({ type: 'leaveNode' })}>
            Leave
          </button>
        </>
      }
      keys={
        <div className="key-row">
          <kbd>S</kbd> <span>Show or hide the wares</span>
        </div>
      }
    />
  );
}

export function EventScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'event') return null;
  const ph = run.phase;
  const ev = ctx.content.db.events[ph.event];
  if (!ev) return null;
  const chosen = ph.chosen !== null ? ev.choices[ph.chosen] : undefined;
  const benchCount = benchUnits(run).length;
  return (
    <div className="screen center event-screen">
      <div className="event-card">
        <h1>{ev.title}</h1>
        <div className="event-rule" aria-hidden="true" />
        <p className="event-text">{ev.text}</p>
        {chosen ? (
          <>
            <p className="event-result">{chosen.result}</p>
            <button className="btn primary" onClick={() => dispatch({ type: 'leaveNode' })}>
              Continue
            </button>
          </>
        ) : (
          <div className="choices">
            {ev.choices.map((c, i) => {
              const r = c.requires;
              const why =
                r?.gold !== undefined && run.gold < r.gold
                  ? `Needs ${r.gold} gold`
                  : r?.items !== undefined && run.inventory.length < r.items
                    ? `Needs ${r.items} loose item`
                    : r?.benchUnits !== undefined && benchCount < r.benchUnits
                      ? 'Needs a unit on the bench'
                      : null;
              return (
                <button
                  key={i}
                  className="btn choice"
                  disabled={why !== null}
                  onClick={() => dispatch({ type: 'eventChoose', index: i })}
                >
                  <span className="choice-mark" aria-hidden="true" />
                  <span className="choice-label">{c.label}</span>
                  {why && <span className="choice-why">{why}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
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
          The road goes on. Your warband, its gear, your gold and your lives march with you into{' '}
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
  const full = run.lives >= ctx.config.run.lives;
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
          onClick={() => dispatch({ type: 'restChoose', choice: 'life' })}
        >
          <Icon name="heart" size={56} className="rest-icon life" />
          <span className="rest-title">Tend wounds</span>
          <span className="rest-desc">Restore {ctx.config.rest.lifeRestore} life.</span>
          {full && <span className="choice-why">Already at full lives</span>}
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
          <dt>Lives left</dt>
          <dd>{run.lives}</dd>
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
