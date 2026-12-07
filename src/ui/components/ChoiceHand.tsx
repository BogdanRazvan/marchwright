import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { assetUrl } from '../../assets/manifest';
import type { EventChoice } from '../../core';
import { choiceCard } from '../eventCards';
import { useGame } from '../store';
import { Icon } from './Icon';
import { ItemIcon, UnitPortrait } from './info';

/**
 * An event's choices as a fanned hand of cards (spec 0090). Clicking a card lifts it and shows "Play"
 * under it. A card you can't play is stamped Barred and fades, all but its reason. Left alone for
 * IDLE_MS with nothing lifted, the first playable card pulses until the pointer moves over the hand.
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
  const [lifted, setLifted] = useState<number | null>(null);
  const n = choices.length;
  const why = choices.map(blocked);
  const up = lifted !== null && lifted < n ? lifted : null;
  const first = why.findIndex((w) => w === null);
  const [idle, setIdle] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIdle(true), IDLE_MS);
  }, []);
  // The pulse only shows with nothing lifted; lifting a card stops the clock.
  useEffect(() => {
    if (up === null) timer.current = setTimeout(() => setIdle(true), IDLE_MS);
    return () => clearTimeout(timer.current);
  }, [up]);
  return (
    <div className="hand-wrap">
      <div className="hand" role="radiogroup" aria-label="Your choices" onPointerMove={wake} onFocus={wake}>
        {choices.map((c, i) => {
          const card = choiceCard(c);
          const bar = why[i] ?? null;
          // A trait the choice needs on your board: shown as that many trait icons, not the word.
          const need = c.requires?.factionOnBoard ?? c.requires?.classOnBoard;
          const needName = need ? (ctx.content.db.traits[need.trait]?.name ?? need.trait) : '';
          const mid = i - (n - 1) / 2;
          const style = { '--r': `${mid * 2}deg`, '--y': `${Math.abs(mid) * 7}px` } as CSSProperties;
          return (
            <div
              key={i}
              className={`hand-slot ${up === i ? 'up' : ''} ${idle && up === null && i === first ? 'nudge' : ''}`}
              style={style}
            >
              <button
                type="button"
                role="radio"
                aria-checked={up === i}
                className={`hand-card ${bar ? 'barred' : ''}`}
                onClick={() => setLifted(i)}
              >
                <span className="hand-face">
                  <span className="hand-kind">
                    <Icon name={card.icon} size={26} />
                    <span>{card.kind}</span>
                  </span>
                  <b className="hand-title">{card.title}</b>
                  {card.detail && <span className="hand-detail">{card.detail}</span>}
                  {c.reward && (
                    <span className="hand-reward">
                      <span className="hand-reward-k">
                        {c.outcomes.some((o) => o.kind === 'fight') ? 'If you win' : 'You get'}
                      </span>
                      {c.reward.gold !== undefined && (
                        <span className="hand-reward-v">
                          <Icon name="coin" size={20} className="hand-coin" />
                          {c.reward.gold} gold
                        </span>
                      )}
                      {c.reward.item && (
                        <span className="hand-reward-v">
                          <ItemIcon id={c.reward.item} size={26} />
                          {db.items[c.reward.item]?.name ?? c.reward.item}
                        </span>
                      )}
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
                      <span className="hand-risk-k">If you lose</span>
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
                    {card.note && !(need && /on your board/.test(card.note)) && (
                      <span className="hand-tag">
                        {/gold/.test(card.note) && <Icon name="coin" size={15} className="hand-coin" />}
                        {/health/.test(card.note) && <Icon name="heart" size={15} />}
                        {card.note}
                      </span>
                    )}
                    {c.pay !== undefined && !card.note?.includes(`${c.pay} gold`) && (
                      <span className="hand-tag">
                        <Icon name="coin" size={15} className="hand-coin" />
                        {c.pay} gold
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
              {up === i && !bar && (
                <button type="button" className="btn primary hand-play" onClick={() => onPlay(i)}>
                  Play
                  {c.pick ? ((c.count ?? 1) > 1 ? `: pick ${c.count}` : ': pick a unit') : ''}
                </button>
              )}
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
