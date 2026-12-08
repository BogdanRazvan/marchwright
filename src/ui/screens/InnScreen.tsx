import { canAcquire, teamSize, type ShopOffer } from '../../core';
import { Gold, Icon } from '../components/Icon';
import { ItemIcon, rarityName, UnitPortrait, UnitTooltip } from '../components/info';
import { Tip } from '../components/Tip';
import { formatMods } from '../format';
import { lineOf } from '../hoverLine';
import { useGame } from '../store';

/**
 * The inn (spec 0099, design pick G "Hearth first"): healing leads, as a large health block with one
 * meal, two meals or fill up; the two hires, the peddler's items and the board slot are rows beside it.
 */
export function InnScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'inn') return null;
  const ph = run.phase;
  const { meal } = ctx.config.places.inn;
  const max = ctx.config.run.health;
  const toFull = Math.max(1, Math.ceil((max - run.health) / meal.heal));
  const choices = [
    { name: 'One meal', meals: 1 },
    { name: 'Two meals', meals: 2 },
    { name: 'Fill up', meals: toFull },
  ];
  /** Why this many meals can't be bought now, or null. */
  const mealWhy = (meals: number): string | null => {
    if (run.health >= max) return 'Full health';
    if (meals > toFull) return toFull === 1 ? 'One meal fills you' : `${toFull} meals fill you`;
    const cost = meals * meal.price;
    return run.gold < cost ? `Need ${cost - run.gold} more gold` : null;
  };
  /** Why an offer can't be bought now, or null. */
  const offerWhy = (o: ShopOffer): string | null => {
    if (o.sold) return o.kind === 'unit' ? 'Hired' : 'Bought';
    if (run.gold < o.price) return `Need ${o.price - run.gold} more gold`;
    if (o.kind === 'unit' && !canAcquire(ctx, run, o.id)) return 'Bench is full';
    return null;
  };
  const rows = ph.offers.map((o, i) => ({ o, i }));
  const offerRow = ({ o, i }: { o: ShopOffer; i: number }) => {
    const why = offerWhy(o);
    const unit = o.kind === 'unit' ? ctx.content.db.units[o.id] : undefined;
    const item = o.kind === 'item' ? ctx.content.db.items[o.id] : undefined;
    const name = unit?.name ?? item?.name ?? o.id;
    // Your units of this hire's line (board and bench): the portrait glows like a recruit card's.
    const owned = unit ? run.units.filter((u) => lineOf(ctx.content, o.id).has(u.def)).length : 0;
    const sub = unit
      ? `${rarityName(unit.rarity)} · ${unit.cost} gold to hire`
      : item
        ? `${item.tier === 1 ? 'Component' : `Tier ${item.tier} item`} · ${formatMods(item.stats).join(', ')}`
        : '';
    return (
      <li key={`${o.id}-${i}`} className={`inn-row ${o.sold ? 'done' : ''}`}>
        {o.kind === 'unit' ? (
          <Tip
            content={
              <>
                {owned > 0 && (
                  <div className="inn-tip-line">
                    You have {owned} {owned === 1 ? 'unit' : 'units'} of this line
                  </div>
                )}
                <UnitTooltip def={o.id} />
              </>
            }
          >
            <span className={`inn-art ${owned > 0 ? 'in-line' : ''}`}>
              <UnitPortrait def={o.id} size={64} />
            </span>
          </Tip>
        ) : (
          <span className="inn-art">
            <ItemIcon id={o.id} size={56} />
          </span>
        )}
        <span className="inn-what">
          <span className="inn-name">{name}</span>
          <span className="inn-sub">{sub}</span>
        </span>
        {o.sold ? (
          <span className="inn-done">{why}</span>
        ) : why ? (
          // Can't be bought now: the price and the reason, in words a disabled button would fade.
          <span className="inn-cant">
            <Gold amount={o.price} size={16} />
            <span className="inn-why">{why}</span>
          </span>
        ) : (
          <button
            className="btn inn-buy"
            aria-label={`${o.kind === 'unit' ? 'Hire' : 'Buy'} ${name} for ${o.price} gold`}
            onClick={() => dispatch({ type: 'innBuy', index: i })}
          >
            {o.kind === 'unit' ? 'Hire' : 'Buy'} <Gold amount={o.price} size={16} />
          </button>
        )}
      </li>
    );
  };
  const slotWhy = ph.slot.sold
    ? 'Bought'
    : run.gold < ph.slot.price
      ? `Need ${ph.slot.price - run.gold} more gold`
      : null;

  return (
    <div className="screen inn-screen">
      <div className="campfire" aria-hidden="true" />
      <header className="inn-head">
        <h1>Inn</h1>
        <p className="lede flavor">A warm room and hot food. Mend before the road.</p>
      </header>
      <div className="inn-layout">
        <section className="plate inn-hearth" aria-label="Your health">
          <span className="inn-k">Your health</span>
          <div className="inn-big">
            <Icon name="heart" size={48} className="inn-heart" />
            <b>{run.health}</b>
            <span className="inn-of">of {max}</span>
          </div>
          <div className="inn-bar" aria-hidden="true">
            <i style={{ width: `${(100 * run.health) / max}%` }} />
          </div>
          <div className="inn-meals">
            {choices.map((c) => {
              const why = mealWhy(c.meals);
              const gain = Math.min(max - run.health, c.meals * meal.heal);
              return (
                <button
                  key={c.name}
                  className="inn-meal"
                  disabled={why !== null}
                  aria-label={`${c.name}: ${c.meals} hot meal${c.meals === 1 ? '' : 's'}, +${gain} health for ${c.meals * meal.price} gold${why ? `. ${why}` : ''}`}
                  onClick={() => dispatch({ type: 'innEat', meals: c.meals })}
                >
                  <span className="inn-meal-name">{c.name}</span>
                  <span className="inn-meal-gain">
                    {run.health >= max ? 'Full health' : `+${gain} health`}
                  </span>
                  {why && run.health < max ? (
                    <span className="inn-why">{why}</span>
                  ) : run.health < max ? (
                    <Gold amount={c.meals * meal.price} size={18} />
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="inn-note">
            A hot meal heals {meal.heal} health for {meal.price} gold. Buy as many as you like, any time you
            are here.
          </p>
        </section>
        <aside className="plate inn-side">
          <span className="inn-k">Hands for hire</span>
          <ul className="inn-list">{rows.filter((r) => r.o.kind === 'unit').map(offerRow)}</ul>
          <span className="inn-k">From the peddler</span>
          <ul className="inn-list">{rows.filter((r) => r.o.kind === 'item').map(offerRow)}</ul>
          <span className="inn-k">A bed for one more</span>
          <ul className="inn-list">
            <li className={`inn-row ${ph.slot.sold ? 'done' : ''}`}>
              <span className="inn-art inn-slot">
                <Icon name="banner" size={36} />
              </span>
              <span className="inn-what">
                <span className="inn-name">Board slot</span>
                <span className="inn-sub">
                  One more unit on the field for the rest of the run (now {teamSize(ctx, run)})
                </span>
              </span>
              {ph.slot.sold ? (
                <span className="inn-done">Bought</span>
              ) : slotWhy ? (
                <span className="inn-cant">
                  <Gold amount={ph.slot.price} size={16} />
                  <span className="inn-why">{slotWhy}</span>
                </span>
              ) : (
                <button
                  className="btn inn-buy"
                  aria-label={`Buy a board slot for ${ph.slot.price} gold`}
                  onClick={() => dispatch({ type: 'innSlot' })}
                >
                  Buy <Gold amount={ph.slot.price} size={16} />
                </button>
              )}
            </li>
          </ul>
          <button className="btn primary inn-leave" onClick={() => dispatch({ type: 'leaveNode' })}>
            Leave the inn
          </button>
        </aside>
      </div>
    </div>
  );
}
