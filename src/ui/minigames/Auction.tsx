import { useState, type CSSProperties } from 'react';
import type { MinigamePhase } from '../../core';
import { bidWins, topRival, type AuctionLot } from '../../core/minigames/auction';
import { canJoin } from '../../core/run/roster';
import { Gold } from '../components/Icon';
import {
  ItemIcon,
  ItemTooltip,
  RarityRibbon,
  UnitPortrait,
  UnitTooltip,
  rarityVars,
} from '../components/info';
import { Tip } from '../components/Tip';
import { useGame } from '../store';
import type { GameUi } from './registry';
import './auction.css';

/** A lot as its real card: the item or the unit, with its tooltip. */
function LotCard({ lot, i, tag, state }: { lot: AuctionLot; i: number; tag: string; state: string }) {
  const { ctx } = useGame();
  const db = ctx.content.db;
  if (lot.kind === 'item') {
    const item = db.items[lot.id];
    return (
      <Tip content={<ItemTooltip id={lot.id} />}>
        <div
          className={`item-card t${item?.tier ?? 1} auction-lot ${state}`}
          style={{ '--i': i } as CSSProperties}
          tabIndex={0}
        >
          <span className="auction-tag">{tag}</span>
          <span className="ic-setting">
            <ItemIcon id={lot.id} size={72} tip={false} />
          </span>
          <span className="card-name">{item?.name}</span>
          <span className="ic-kind">{item?.tier === 1 ? 'Component' : `Tier ${item?.tier} item`}</span>
        </div>
      </Tip>
    );
  }
  return (
    <Tip content={<UnitTooltip def={lot.id} />}>
      <div
        className={`item-card prize-unit auction-lot ${state}`}
        style={{ '--i': i, ...rarityVars(lot.id) } as CSSProperties}
        tabIndex={0}
      >
        <RarityRibbon def={lot.id} />
        <span className="auction-tag">{tag}</span>
        <span className="ic-setting">
          <UnitPortrait def={lot.id} size={72} animate={false} />
        </span>
        <span className="card-name">{db.units[lot.id]?.name}</span>
        <span className="ic-kind">Joins your warband</span>
      </div>
    </Tip>
  );
}

/** One sealed lot opened: your bid, each rival's, and who takes it. The newest row plays its reveal. */
function BidRow({ setup, i, bid }: { setup: AuctionSetup; i: number; bid: number }) {
  const { ctx } = useGame();
  const db = ctx.content.db;
  const lot = setup.lots[i];
  const name = lot ? (lot.kind === 'item' ? db.items[lot.id]?.name : db.units[lot.id]?.name) : '';
  const won = bidWins(setup, i, bid);
  const top = topRival(setup, i);
  const who = setup.rivals.find((r) => (r.bids[i] ?? 0) === top)?.name ?? '';
  const bids = [
    { who: 'You', bid, best: won, you: true },
    ...setup.rivals.map((r) => ({
      who: r.name,
      bid: r.bids[i] ?? 0,
      best: !won && (r.bids[i] ?? 0) === top,
      you: false,
    })),
  ];
  return (
    <li className="auction-row">
      <span className="auction-row-lot">{name}</span>
      {bids.map((b, n) => (
        <span
          key={n}
          className={`auction-chip${b.best ? ' best' : ''}${b.you ? ' you' : ''}`}
          style={{ '--n': n } as CSSProperties}
        >
          {b.who} <b>{b.you && b.bid === 0 ? 'pass' : b.bid}</b>
        </span>
      ))}
      <span
        className={`auction-verdict ${won ? 'auction-won' : 'auction-lost'}`}
        style={{ '--n': bids.length } as CSSProperties}
      >
        {won ? `Yours for ${bid} gold` : `${who} takes it`}
      </span>
    </li>
  );
}

type AuctionSetup = Extract<MinigamePhase['setup'], { game: 'auction' }>;

function AuctionPlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, run, dispatch } = useGame();
  const setup = ph.setup.game === 'auction' ? ph.setup : null;
  const [bid, setBid] = useState(1);
  if (!setup || !run) return null;
  const bids = ph.state.moves ?? [];
  const at = bids.length;
  const lot = setup.lots[at];
  const gold = run.gold;
  const shown = Math.min(bid, gold);
  const full = lot?.kind === 'unit' && !canJoin(ctx, run, lot.id);
  const seal = (n: number): void => {
    dispatch({ type: 'minigameMove', move: n });
    setBid(1);
  };
  const lots = setup.lots.length;
  const result = (i: number): { tag: string; state: string } => {
    const b = bids[i];
    if (b === undefined) return { tag: `Lot ${i + 1} of ${lots}`, state: 'now' };
    return bidWins(setup, i, b) ? { tag: `Yours for ${b}`, state: 'won' } : { tag: 'Lost', state: 'lost' };
  };
  const canBid = !full && gold > 0;
  return (
    <div className="panel-play auction-play">
      <div className={`auction-lots${lot ? '' : ' is-end'}`}>
        {/* Only the lot up for bids; once all are sealed, every lot with how it went. */}
        {setup.lots.map((l, i) =>
          lot && i !== at ? null : <LotCard key={i} lot={l} i={i} {...result(i)} />,
        )}
      </div>
      {bids.length > 0 && (
        <ol className="auction-log" aria-live="polite">
          {bids.map((b, i) => (
            <BidRow key={i} setup={setup} i={i} bid={b} />
          ))}
        </ol>
      )}
      {lot && (
        <>
          <p className="panel-status">
            {full
              ? 'Your warband is full: you can only pass.'
              : gold > 0
                ? `Bid up to ${gold} gold, or pass. The top bid wins; ties go to you.`
                : 'No gold left: you can only pass.'}
          </p>
          <div className="auction-bid" role="group" aria-label="Your sealed bid">
            <button
              type="button"
              className="btn auction-step"
              aria-label="Bid 1 less"
              disabled={shown <= 1 || !canBid}
              onClick={() => setBid(Math.max(1, shown - 1))}
            >
              −
            </button>
            <span className="auction-val" aria-live="polite">
              <Gold amount={canBid ? shown : 0} size={20} />
            </span>
            <button
              type="button"
              className="btn auction-step"
              aria-label="Bid 1 more"
              disabled={shown >= gold || !canBid}
              onClick={() => setBid(Math.min(gold, shown + 1))}
            >
              +
            </button>
          </div>
          <div className="minigame-actions">
            <button
              type="button"
              className="btn primary"
              disabled={!canBid || shown < 1}
              onClick={() => seal(shown)}
            >
              Bid {canBid ? shown : 0} gold
            </button>
            <button type="button" className="btn" onClick={() => seal(0)}>
              Pass
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Spec 0111: the Sealed Auction. */
export const auctionUi: GameUi = {
  title: 'The Sealed Auction',
  rules:
    'Lots come up one at a time. Seal a bid on each, or pass. Two rivals bid too: the top bid buys the lot, and ties go to you.',
  reward: () => 'Each lot you win: a component, a unit, a finished item.',
  risk: () => 'Your bid, on each lot you win.',
  verdict: (ph) => {
    const n = ph.state.prizes?.length ?? 0;
    if (n === 0) return 'No lots won. Your purse is untouched.';
    return `Sold! You win ${n} lot${n === 1 ? '' : 's'}.`;
  },
  Play: AuctionPlay,
};
