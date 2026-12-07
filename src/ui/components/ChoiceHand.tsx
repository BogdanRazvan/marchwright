import { useState, type CSSProperties } from 'react';
import { assetUrl } from '../../assets/manifest';
import type { EventChoice } from '../../core';
import { choiceCard } from '../eventCards';
import { useGame } from '../store';
import { Icon } from './Icon';

/**
 * An event's choices as a fanned hand of cards (spec 0090). Clicking a card lifts it; "Play this card"
 * acts on it. A card you can't play is stamped Barred and fades, all but its reason.
 */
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
  const [lifted, setLifted] = useState<number | null>(null);
  const n = choices.length;
  const why = choices.map(blocked);
  const up = lifted !== null && lifted < n ? lifted : null;
  const upCard = up !== null ? choices[up] : undefined;
  return (
    <div className="hand-wrap">
      <div className="hand" role="radiogroup" aria-label="Your choices">
        {choices.map((c, i) => {
          const card = choiceCard(c);
          const bar = why[i] ?? null;
          // A trait the choice needs on your board: shown as that many trait icons, not the word.
          const need = c.requires?.factionOnBoard ?? c.requires?.classOnBoard;
          const needName = need ? (ctx.content.db.traits[need.trait]?.name ?? need.trait) : '';
          const mid = i - (n - 1) / 2;
          const style = { '--r': `${mid * 2}deg`, '--y': `${Math.abs(mid) * 7}px` } as CSSProperties;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={up === i}
              className={`hand-card ${bar ? 'barred' : ''}`}
              style={style}
              onClick={() => setLifted(i)}
            >
              <span className="hand-face">
                <span className="hand-kind">
                  <Icon name={card.icon} size={26} />
                  <span>{card.kind}</span>
                </span>
                <b className="hand-title">{card.title}</b>
                {card.detail && <span className="hand-detail">{card.detail}</span>}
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
                  {card.note && !(need && /on your board/.test(card.note)) && (
                    <span className="hand-tag">
                      {/gold/.test(card.note) && <Icon name="coin" size={15} />}
                      {/health/.test(card.note) && <Icon name="heart" size={15} />}
                      {card.note}
                    </span>
                  )}
                  {c.pay !== undefined && !card.note?.includes(`${c.pay} gold`) && (
                    <span className="hand-tag">
                      <Icon name="coin" size={15} />
                      {c.pay} gold
                    </span>
                  )}
                </span>
                {c.risk && (
                  <span className="hand-risk">
                    <b className="hand-bang" aria-hidden="true">
                      !
                    </b>
                    <span>{c.risk}</span>
                  </span>
                )}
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
          );
        })}
      </div>
      <div className="hand-bar">
        {upCard && up !== null ? (
          <>
            <span>
              In hand: <b>{choiceCard(upCard).title}</b>
              {why[up] ? ' · barred' : ''}
            </span>
            {why[up] ? (
              <button type="button" className="btn" aria-disabled="true">
                <Icon name="lock" size={18} />
                Barred
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={() => onPlay(up)}>
                Play this card
                {upCard.pick
                  ? (upCard.count ?? 1) > 1
                    ? `: pick your ${upCard.count}`
                    : ': pick a unit'
                  : ''}
              </button>
            )}
          </>
        ) : (
          <span>Click a card to lift it.</span>
        )}
        {why.every((w) => w !== null) && (
          <button type="button" className="btn" onClick={onWalkAway}>
            Walk away
          </button>
        )}
      </div>
    </div>
  );
}
