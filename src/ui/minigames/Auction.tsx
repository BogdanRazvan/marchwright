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
  const result = (i: number): { tag: string; state: string } => {
    const b = bids[i];
    if (b === undefined) return i === at ? { tag: 'Up now', state: 'now' } : { tag: 'Later', state: 'later' };
    return bidWins(setup, i, b) ? { tag: `Yours for ${b}`, state: 'won' } : { tag: 'Lost', state: 'lost' };
  };
  return (
    <div className="panel-play auction-play">
      <div className="auction-lots">
        {/* Only the lot up for bids; once all are sealed, every lot with how it went. */}
        {setup.lots.map((l, i) =>
          lot && i !== at ? null : <LotCard key={i} lot={l} i={i} {...result(i)} />,
        )}
      </div>
      {bids.length > 0 && (
        <ol className="auction-log">
          {bids.map((b, i) => {
            const top = topRival(setup, i);
            const who = setup.rivals.find((r) => (r.bids[i] ?? 0) === top)?.name ?? '';
            return (
              <li key={i}>
                Lot {i + 1}: you {b ? b : 'passed'},{' '}
                {setup.rivals.map((r) => `${r.name} ${r.bids[i] ?? 0}`).join(', ')} →{' '}
                {bidWins(setup, i, b) ? (
                  <span className="auction-won">yours for {b} gold</span>
                ) : (
                  <span className="auction-lost">{who} takes it</span>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {lot && (
        <>
          <p className="panel-status" aria-live="polite">
            Lot {at + 1} of {setup.lots.length}.{' '}
            {full
              ? 'No room in your warband: you can only pass.'
              : gold > 0
                ? `Seal up to ${gold} gold, or pass. ${setup.rivals.map((r) => r.name).join(' and ')} bid too; ties go to you.`
                : 'Your purse is empty: you can only pass.'}
          </p>
          <div className="auction-bid" role="group" aria-label="Your sealed bid">
            <button
              type="button"
              className="btn auction-step"
              aria-label="Bid 1 less"
              disabled={shown <= 1 || full}
              onClick={() => setBid(Math.max(1, shown - 1))}
            >
              −
            </button>
            <span className="auction-val" aria-live="polite">
              <Gold amount={full || gold === 0 ? 0 : shown} size={20} />
            </span>
            <button
              type="button"
              className="btn auction-step"
              aria-label="Bid 1 more"
              disabled={shown >= gold || full}
              onClick={() => setBid(Math.min(gold, shown + 1))}
            >
              +
            </button>
          </div>
          <div className="minigame-actions">
            <button
              type="button"
              className="btn primary"
              disabled={full || gold === 0 || shown < 1}
              onClick={() => seal(shown)}
            >
              Seal {shown} gold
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
    'Three lots, one at a time. Seal a bid on each, or pass. Old Marta and Sir Edric bid too. The highest bid takes the lot and pays it; ties go to you.',
  reward: () => 'The lots you win: a component, a unit, a finished item.',
  risk: () => 'What you bid on the lots you win.',
  verdict: (ph) => {
    const n = ph.state.prizes?.length ?? 0;
    if (n === 0) return 'You go home with nothing, and your purse untouched.';
    return `The gavel falls. You win ${n} lot${n === 1 ? '' : 's'}.`;
  },
  Play: AuctionPlay,
};
