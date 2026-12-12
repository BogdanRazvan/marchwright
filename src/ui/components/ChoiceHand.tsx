import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { assetUrl } from '../../assets/manifest';
import type { EventChoice } from '../../core';
import { choiceCard } from '../eventCards';
import { useGame } from '../store';
import { Icon } from './Icon';
import { ItemFacts, UnitPortrait } from './info';

/**
 * An event's choices as a fanned hand of cards (spec 0090). Clicking a card plays it at once (2026-12-07:
 * no lift and Play button step). A card you can't play is stamped Barred and fades, all but its reason.
 * Left alone for IDLE_MS, the first playable card pulses until the pointer moves over the hand.
 */
const IDLE_MS = 5000;

/** "If you lose: your 2 are wounded, …" as "Your 2 are wounded, …": the row's label says the first part. */
const loseText = (risk: string): string => {
  const rest = risk.replace(/^If you lose:\s*/i, '');
  return rest.charAt(0).toUpperCase() + rest.slice(1);
};

export function ChoiceHand({
  choices,
  blocked,
  onPlay,
  onWalkAway,
}: {
  choices: readonly EventChoice[];
  blocked: (c: EventChoice) => string | null;
  onPlay: (index: number) => void;
  onWalkAway: () => void;
}) {
  const { ctx } = useGame();
  const db = ctx.content.db;
  const n = choices.length;
  const why = choices.map(blocked);
  const first = why.findIndex((w) => w === null);
  const [idle, setIdle] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIdle(true), IDLE_MS);
  }, []);
  useEffect(() => {
    timer.current = setTimeout(() => setIdle(true), IDLE_MS);
    return () => clearTimeout(timer.current);
  }, []);
  return (
    <div className="hand-wrap">
      <div className="hand" role="group" aria-label="Your choices" onPointerMove={wake} onFocus={wake}>
        {choices.map((c, i) => {
          const card = choiceCard(c);
          // A gold or health tag the choice takes from you: says so, in red, so it never reads as a gain.
          const paid = (note: string): boolean =>
            (/gold/.test(note) &&
              (c.pay !== undefined || c.outcomes.some((o) => o.kind === 'gold' && o.amount < 0))) ||
            (/health/.test(note) && c.outcomes.some((o) => o.kind === 'health' && o.amount < 0));
          // "Take the Phoenix Plume" or "Take 12 gold" over a "You get" box that shows the same: no title.
          const got = c.reward?.item ? db.items[c.reward.item]?.name : undefined;
          const echo =
            (got !== undefined && card.title === `Take the ${got}`) ||
            (c.reward?.gold !== undefined && card.title === `Take ${c.reward.gold} gold`);
          const title = echo ? '' : card.title;
          const bar = why[i] ?? null;
          // A trait the choice needs on your board: shown as that many trait icons, not the word.
          const need = c.requires?.factionOnBoard ?? c.requires?.classOnBoard;
          const needName = need ? (ctx.content.db.traits[need.trait]?.name ?? need.trait) : '';
          const mid = i - (n - 1) / 2;
          const style = { '--r': `${mid * 2}deg`, '--y': `${Math.abs(mid) * 7}px` } as CSSProperties;
          return (
            <div key={i} className={`hand-slot ${idle && i === first ? 'nudge' : ''}`} style={style}>
              <button
                type="button"
                className={`hand-card ${bar ? 'barred' : ''} ${title ? '' : 'no-title'} ${c.sealed ? 'sealed' : ''}`}
                aria-disabled={bar ? true : undefined}
                onClick={() => {
                  if (!bar) onPlay(i);
                }}
              >
                <span className="hand-face">
                  <span className="hand-kind">
                    <Icon name={card.icon} size={26} />
                    <span>{card.kind}</span>
                  </span>
                  {title && <b className="hand-title">{title}</b>}
                  {card.detail && <span className="hand-detail">{card.detail}</span>}
                  {c.sealed && <span className="hand-sealed">Sealed</span>}
                  {c.reward && (
                    <span className="hand-reward">
                      <span className="hand-reward-k">
                        {c.outcomes.some(
                          (o) =>
                            o.kind === 'fight' ||
                            o.kind === 'challenge' ||
                            o.kind === 'gamble' ||
                            o.kind === 'markTarget',
                        )
                          ? 'If you win'
                          : 'You get'}
                      </span>
                      {c.reward.gold !== undefined && (
                        <span className="hand-reward-v">
                          <Icon name="coin" size={20} className="hand-coin" />
                          {c.reward.gold} gold
                        </span>
                      )}
                      {c.reward.item && <ItemFacts id={c.reward.item} />}
                      {c.reward.unit && (
                        <span className="hand-reward-v">
                          <UnitPortrait def={c.reward.unit} size={30} animate={false} />
                          {db.units[c.reward.unit]?.name ?? c.reward.unit}
                        </span>
                      )}
                    </span>
                  )}
                  {c.risk && (
                    <span className="hand-risk">
                      <span className="hand-risk-k">
                        {/^If you lose/i.test(c.risk) ? 'If you lose' : 'The catch'}
                      </span>
                      <span className="hand-risk-v">
                        <b className="hand-bang" aria-hidden="true">
                          !
                        </b>
                        <span>{loseText(c.risk)}</span>
                      </span>
                    </span>
                  )}
                  {need && (
                    <span className="hand-need">
                      <span className="hand-need-k">Needs</span>
                      <span
                        className="hand-need-icons"
                        role="img"
                        title={needName}
                        aria-label={`${need.count} ${needName}`}
                      >
                        {need.count > 4 && <b>{need.count}×</b>}
                        {Array.from({ length: need.count > 4 ? 1 : need.count }, (_, k) => (
                          <img
                            key={k}
                            src={assetUrl('trait', need.trait)}
                            width={24}
                            height={24}
                            alt=""
                            draggable={false}
                          />
                        ))}
                      </span>
                      <span>on your board</span>
                      {!bar && <Icon name="check" size={16} className="hand-need-ok" />}
                    </span>
                  )}
                  <span className="hand-tags">
                    {c.outcomes.some((o) => o.kind === 'boardStats' || (o.kind === 'bless' && !o.fights)) && (
                      <span className="hand-tag">For the next {ctx.config.run.blessingFights} fights</span>
                    )}
                    {c.outcomes.map((o, k) =>
                      o.kind === 'bless' && o.fights ? (
                        <span key={`f${k}`} className="hand-tag">
                          For the next {o.fights} fights
                        </span>
                      ) : null,
                    )}
                    {card.note && !(need && /on your board/.test(card.note)) && (
                      <span className={`hand-tag ${paid(card.note) ? 'cost' : ''}`}>
                        {/gold/.test(card.note) && <Icon name="coin" size={15} className="hand-coin" />}
                        {/health/.test(card.note) && <Icon name="heart" size={15} />}
                        {paid(card.note) ? `You pay ${card.note}` : card.note}
                      </span>
                    )}
                    {c.pay !== undefined && !card.note?.includes(`${c.pay} gold`) && (
                      <span className="hand-tag cost">
                        <Icon name="coin" size={15} className="hand-coin" />
                        You pay {c.pay} gold
                      </span>
                    )}
                  </span>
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
          );
        })}
      </div>
      {why.every((w) => w !== null) && (
        <button type="button" className="btn hand-away" onClick={onWalkAway}>
          Walk away
        </button>
      )}
    </div>
  );
}
