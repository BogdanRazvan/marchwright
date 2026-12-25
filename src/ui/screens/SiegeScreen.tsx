import type { CSSProperties } from 'react';
import { boardUnits, bossPaidFor, hoardAtStake, siegeGoesOn, type PrizeCard } from '../../core';
import { Icon } from '../components/Icon';
import {
  ItemIcon,
  ItemTooltip,
  RarityRibbon,
  UnitPortrait,
  UnitTooltip,
  rarityVars,
} from '../components/info';
import { MapDialog } from '../components/MapDialog';
import { Tip } from '../components/Tip';
import { SIEGE_FIGHTS, stars } from '../format';
import { useGame } from '../store';
import '../places.css';

/** The three fights as a row of marks: taken, the next, to come (spec 0104). */
function SiegeTrack({ fight }: { fight: number }) {
  return (
    <ol className="siege-waves siege-fights" aria-label="The siege's fights">
      {(['wall', 'courtyard', 'keep'] as const).map((stage, i) => {
        const state = i < fight ? 'taken' : i === fight ? 'next' : 'to come';
        return (
          <li
            key={stage}
            className={i < fight ? 'held' : i === fight ? 'next' : ''}
            aria-label={`${SIEGE_FIGHTS[stage].name}: ${state}`}
          >
            <b>{i + 1}</b>
            <span>{SIEGE_FIGHTS[stage].name}</span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Between a siege's fights (spec 0104): what was taken, your board (healed fully), the next fight's
 * enemies, and one card to go on. There is no leaving: the siege is all or nothing.
 */
export function SiegeScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'siege') return null;
  const sg = run.phase;
  const db = ctx.content.db;
  const next = sg.fights[sg.fight];
  if (!siegeGoesOn(sg) || !next) return null;
  const units = boardUnits(run);
  const taken = sg.fights[sg.fight - 1];
  const head = taken ? `${SIEGE_FIGHTS[taken.stage].name} is taken. Your line is healed.` : 'The siege.';
  const go = next.stage === 'keep' ? 'Storm the keep' : 'Into the courtyard';
  return (
    <MapDialog title="The Siege" lede={head} className="siege-card">
      <SiegeTrack fight={sg.fight} />
      <div className="place-row">
        {units.map((u) => (
          <figure key={u.uid} className="place-unit" style={rarityVars(u.def)}>
            <RarityRibbon def={u.def} />
            <UnitPortrait def={u.def} size={64} animate={false} />
            <figcaption>
              <b>{db.units[u.def]?.name}</b>
              <span>{stars(db.units[u.def]?.stars ?? 1)}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      {hoardAtStake(run, sg.node) && (
        <p className="place-note">Lose here and the hoard at the end of this detour is gone too.</p>
      )}
      <p className="place-note">
        {SIEGE_FIGHTS[next.stage].name}: {SIEGE_FIGHTS[next.stage].line}
      </p>
      <div className="place-row">
        {next.enemy.map((m, i) => (
          <figure key={i} className={`place-unit${m.lord ? ' lord' : ''}`} style={rarityVars(m.def)}>
            <RarityRibbon def={m.def} />
            <UnitPortrait def={m.def} size={56} animate={false} />
            <figcaption>
              <b>
                {m.lord ? 'Lord ' : ''}
                {db.units[m.def]?.name}
              </b>
              <span>{stars(db.units[m.def]?.stars ?? 1)}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="hand-wrap">
        <div className="hand" role="group" aria-label="Your choice">
          <div className="hand-slot" style={{ '--r': '0deg', '--y': '3px' } as CSSProperties}>
            <button type="button" className="hand-card" onClick={() => dispatch({ type: 'siegeNext' })}>
              <span className="hand-face">
                <span className="hand-kind">
                  <Icon name="swords" size={26} />
                  <span>Fight</span>
                </span>
                <b className="hand-title">{go}</b>
                <span className="hand-detail">
                  Fight {sg.fight + 1} of {sg.fights.length}.
                </span>
                <span className="hand-reward">
                  <span className="hand-reward-k">Win all three</span>
                  <span className="hand-reward-v">
                    <Icon name="coin" size={20} className="hand-coin" />
                    {ctx.config.places.siege.prizeGold} gold and a prize
                  </span>
                </span>
                <span className="hand-risk">
                  <span className="hand-risk-k">If you lose</span>
                  <span className="hand-risk-v">
                    <b className="hand-bang" aria-hidden="true">
                      !
                    </b>
                    <span>Health, and the siege gives nothing.</span>
                  </span>
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </MapDialog>
  );
}

/** A prize's cards (specs 0104 and 0153): pick one, an item or a unit for your team. */
function PrizeCards({ cards, onPick }: { cards: readonly PrizeCard[]; onPick: (index: number) => void }) {
  const { ctx } = useGame();
  const db = ctx.content.db;
  return (
    <div className="offers treasure-offers">
      {cards.map((c, i) =>
        c.kind === 'item' ? (
          <Tip key={`i${c.id}${i}`} content={<ItemTooltip id={c.id} />}>
            <button
              className={`item-card t${db.items[c.id]?.tier ?? 1}`}
              style={{ '--i': i } as CSSProperties}
              onClick={() => onPick(i)}
            >
              <span className="ic-setting">
                <ItemIcon id={c.id} size={84} tip={false} />
              </span>
              <span className="card-name">{db.items[c.id]?.name}</span>
              <span className="ic-kind">
                {db.items[c.id]?.relic ? 'Relic' : `Tier ${db.items[c.id]?.tier}`}
              </span>
            </button>
          </Tip>
        ) : (
          <Tip key={`u${c.id}`} content={<UnitTooltip def={c.id} />}>
            <button
              className="item-card prize-unit"
              style={{ '--i': i, ...rarityVars(c.id) } as CSSProperties}
              onClick={() => onPick(i)}
            >
              <RarityRibbon def={c.id} />
              <span className="ic-setting">
                <UnitPortrait def={c.id} size={84} animate={false} />
              </span>
              <span className="card-name">{db.units[c.id]?.name}</span>
              <span className="ic-kind">Joins your warband</span>
            </button>
          </Tip>
        ),
      )}
    </div>
  );
}

/** The castle is taken (spec 0104): the gold is paid; pick a strong item or a unit for your team. */
export function SiegePrizeScreen() {
  const { run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'siegePrize') return null;
  const ph = run.phase;
  return (
    <MapDialog
      title="The castle is taken"
      lede={`Its lord has fallen. You take ${ph.gold} gold from the treasury, and one more thing.`}
      className="siege-prize"
    >
      <PrizeCards cards={ph.cards} onPick={(index) => dispatch({ type: 'siegePrize', index })} />
    </MapDialog>
  );
}

/** An act's boss is beaten (spec 0153): the gold is paid; pick an item, a unit or the boss's relic. */
export function BossPrizeScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'bossPrize') return null;
  const ph = run.phase;
  const act = ctx.content.db.acts[run.act];
  const beaten = act && bossPaidFor(act, ph.cards);
  const boss = beaten && ctx.content.db.units[beaten.unit];
  return (
    <MapDialog
      title={`${boss?.name ?? 'The boss'} has fallen`}
      lede={`You take ${ph.gold} gold, and one more thing.`}
      className="siege-prize"
    >
      <PrizeCards cards={ph.cards} onPick={(index) => dispatch({ type: 'bossPrize', index })} />
    </MapDialog>
  );
}
