import { useState, type DragEvent } from 'react';
import {
  itemAt,
  reforgeBlocked,
  reforgePrice,
  splitBlocked,
  type ItemRef,
  type Offer,
  type PlayerAction,
} from '../../core';
import { ItemIcon, ItemTooltip } from '../components/info';
import { Gold } from '../components/Icon';
import { MapDialog } from '../components/MapDialog';
import { Tip } from '../components/Tip';
import { formatMods } from '../format';
import { useGame } from '../store';
import { tierNames } from '../theme';

const keyOf = (r: ItemRef): string => (r.kind === 'bench' ? `b${r.index}` : `u${r.uid}:${r.index}`);

/** The two jobs the smith does: which action, and why an item can't have it. */
type Job = 'reforge' | 'split';

/**
 * The smithy (spec 0161): your items, loose and carried, are dragged onto the anvil (reforge) or the wedge
 * (take apart); a click or Enter picks one, and then each becomes a button. The smith's own goods sell at the side.
 */
export function SmithyScreen() {
  const { ctx, run, dispatch } = useGame();
  const [dragging, setDragging] = useState<ItemRef | null>(null);
  const [picked, setPicked] = useState<ItemRef | null>(null);
  const [over, setOver] = useState<Job | null>(null);
  if (!run || run.phase.kind !== 'smithy') return null;
  const ph = run.phase;
  const db = ctx.content.db;
  const name = (id: string): string => db.items[id]?.name ?? id;

  const owned: { ref: ItemRef; id: string; holder: string | null }[] = [
    ...run.inventory.map((id, index) => ({ ref: { kind: 'bench' as const, index }, id, holder: null })),
    ...run.units.flatMap((u) =>
      u.items.map((id, index) => ({
        ref: { kind: 'unit' as const, uid: u.uid, index },
        id,
        holder: db.units[u.def]?.name ?? u.def,
      })),
    ),
  ];
  const active = dragging ?? picked;
  const activeId = active ? itemAt(run, active) : undefined;
  const whyNot = (job: Job, id: string): string | null =>
    job === 'reforge' ? reforgeBlocked(ctx, run, id) : splitBlocked(ctx, id);
  const work = (job: Job, ref: ItemRef): void => {
    const action: PlayerAction = { type: job === 'reforge' ? 'smithyReforge' : 'smithySplit', item: ref };
    dispatch(action);
    setPicked(null);
    setDragging(null);
    setOver(null);
  };

  const zone = (job: Job, title: string, note: string) => {
    const why = activeId !== undefined ? whyNot(job, activeId) : null;
    const ready = activeId !== undefined && why === null;
    const said = ready
      ? job === 'reforge'
        ? `Reforge ${name(activeId)} for ${reforgePrice(ctx, activeId)} gold`
        : `Take ${name(activeId)} apart`
      : (why ?? note);
    return (
      <button
        type="button"
        className={`smith-zone ${job}${ready ? ' ready' : ''}${over === job && ready ? ' over' : ''}`}
        aria-disabled={!ready}
        aria-label={`${title}. ${said}`}
        onClick={() => {
          if (ready && picked) work(job, picked);
        }}
        onDragOver={(e: DragEvent) => {
          if (!ready) return;
          e.preventDefault();
          if (over !== job) setOver(job);
        }}
        onDragLeave={() => setOver(null)}
        onDrop={(e: DragEvent) => {
          e.preventDefault();
          if (ready && dragging) work(job, dragging);
        }}
      >
        <svg viewBox="0 0 100 70" className="smith-tool" aria-hidden="true">
          {job === 'reforge' ? (
            <path d="M6 14H28V10H94V20Q74 22 66 34V44H76L84 60H26L34 44H42V36Q38 28 26 28Q12 28 6 14Z" />
          ) : (
            <path d="M44 4H56V26L50 40L44 26ZM8 46H42L36 62H8ZM58 46H92V62H64Z" />
          )}
        </svg>
        <span className="smith-zone-name">{title}</span>
        <span className={`smith-zone-note${why ? ' why' : ''}`}>{said}</span>
      </button>
    );
  };

  const offerRow = (o: Offer, i: number) => {
    const it = db.items[o.id];
    const short = o.price - run.gold;
    return (
      <li key={`${o.id}-${i}`} className={`inn-row ${o.sold ? 'done' : ''}`}>
        <span className="inn-art">
          <ItemIcon id={o.id} size={56} />
        </span>
        <span className="inn-what">
          <span className="inn-name">{it?.name ?? o.id}</span>
          <span className="inn-sub">
            {tierNames[(it?.tier ?? 1) - 1]} · {it ? formatMods(it.stats).join(', ') : ''}
          </span>
        </span>
        {o.sold ? (
          <span className="inn-done">Bought</span>
        ) : short > 0 ? (
          <span className="inn-cant">
            <Gold amount={o.price} size={16} />
            <span className="inn-why">Need {short} more gold</span>
          </span>
        ) : (
          <button
            className="btn inn-buy"
            aria-label={`Buy ${it?.name ?? o.id} for ${o.price} gold`}
            onClick={() => dispatch({ type: 'smithyBuy', index: i })}
          >
            Buy <Gold amount={o.price} size={16} />
          </button>
        )}
      </li>
    );
  };

  const left = ph.reforges;
  return (
    <MapDialog
      title="Smithy"
      lede="A hot forge and a patient smith. Bring what you have, or buy what hangs on the wall."
      className="inn-dialog smith-dialog"
    >
      <div className="inn-layout">
        <section className="plate smith-work" aria-label="The smith's work">
          <div className="smith-zones">
            {zone(
              'reforge',
              'Reforge',
              left > 0
                ? `Turns an item into a random other one of its rarity. ${left} left.`
                : 'The smith is done reforging today',
            )}
            {zone('split', 'Take apart', 'Gives back the parts an item is made of. Free.')}
          </div>
          <div className="smith-last" aria-live="polite">
            {ph.worked && (
              <>
                <ItemIcon id={ph.worked.from} size={40} />
                <span className="op" aria-hidden="true">
                  ▸
                </span>
                {ph.worked.into.map((id, k) => (
                  <ItemIcon key={k} id={id} size={48} />
                ))}
                <span>
                  {name(ph.worked.from)} became {ph.worked.into.map(name).join(' and ')}.
                </span>
              </>
            )}
          </div>
          <span className="inn-k">Your items</span>
          {owned.length === 0 ? (
            <p className="inn-note">You have no items yet.</p>
          ) : (
            <ul className="smith-items">
              {owned.map(({ ref, id, holder }) => (
                <li key={keyOf(ref)}>
                  <Tip content={<ItemTooltip id={id} />}>
                    <div
                      className={`inv-item${picked && keyOf(picked) === keyOf(ref) ? ' selected' : ''}`}
                      draggable
                      role="button"
                      tabIndex={0}
                      aria-pressed={picked !== null && keyOf(picked) === keyOf(ref)}
                      aria-label={`${name(id)}${holder ? `, carried by ${holder}` : ''}`}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', `smith:${keyOf(ref)}`);
                        e.dataTransfer.effectAllowed = 'move';
                        // After the event: Firefox and Chromium drop a drag whose source changes in it.
                        setTimeout(() => setDragging(ref), 0);
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        setOver(null);
                      }}
                      onClick={() => setPicked(picked && keyOf(picked) === keyOf(ref) ? null : ref)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter' && e.key !== ' ') return;
                        e.preventDefault();
                        setPicked(ref);
                      }}
                    >
                      <ItemIcon id={id} size={52} tip={false} />
                    </div>
                  </Tip>
                  {holder && <span className="smith-holder">{holder}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside className="plate inn-side">
          <span className="inn-k">On the wall</span>
          <ul className="inn-list">{ph.offers.map(offerRow)}</ul>
          <button className="btn primary inn-leave" onClick={() => dispatch({ type: 'leaveNode' })}>
            Leave the smithy
          </button>
        </aside>
      </div>
    </MapDialog>
  );
}
