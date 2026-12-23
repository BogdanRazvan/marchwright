/**
 * What a detour (spec 0096) or an event choice (spec 0109) came to: a "You got" row in green, an "It
 * cost you" row in red, and what waits on the road ahead.
 */
import type { ReactNode } from 'react';
import type { EventResult } from '../../core';
import { formatMods } from '../format';
import { omenGood, omenText } from '../omens';
import { useGame } from '../store';
import { Icon } from './Icon';
import { ItemIcon, UnitPortrait } from './info';

export function GainLoss({ result, empty }: { result: EventResult; empty?: string }) {
  const { ctx } = useGame();
  const db = ctx.content.db;
  const got: ReactNode[] = [];
  const cost: ReactNode[] = [];
  const row = (key: string, body: ReactNode) => (
    <span key={key} className="hand-reward-v">
      {body}
    </span>
  );
  if (result.gold > 0)
    got.push(
      row(
        'gold',
        <>
          <Icon name="coin" size={20} className="hand-coin" />
          {result.gold} gold
        </>,
      ),
    );
  if (result.health > 0)
    got.push(
      row(
        'hp',
        <>
          <Icon name="heart" size={18} /> {result.health} health back
        </>,
      ),
    );
  result.items.forEach((it, i) =>
    got.push(
      row(
        `i${i}`,
        <>
          <ItemIcon id={it} size={26} />
          {db.items[it]?.name ?? it}
        </>,
      ),
    ),
  );
  result.units.forEach((u, i) =>
    got.push(
      row(
        `u${i}`,
        <>
          <UnitPortrait def={u} size={30} animate={false} />
          {db.units[u]?.name ?? u} joins you
        </>,
      ),
    ),
  );
  if (result.stats)
    got.push(
      row(
        'stats',
        <>
          <Icon name="banner" size={18} /> Your board: {formatMods(result.stats).join(', ')} for the next{' '}
          {ctx.config.run.blessingFights} fights
        </>,
      ),
    );
  result.blessed?.forEach((b, i) => {
    const who = db.traits[b.who]?.name
      ? `Your ${db.traits[b.who]?.name.replace(/^The /, '')}`
      : (db.units[b.who]?.name ?? 'Your unit');
    got.push(
      row(
        `b${i}`,
        <>
          <Icon name="banner" size={18} /> {who}: {formatMods(b.stats).join(', ')} for the next {b.fights}{' '}
          fights
        </>,
      ),
    );
  });
  if (result.gold < 0)
    cost.push(
      row(
        'gold',
        <>
          <Icon name="coin" size={20} className="hand-coin" />
          {-result.gold} gold
        </>,
      ),
    );
  if (result.health < 0)
    cost.push(
      row(
        'hp',
        <>
          <Icon name="heart" size={18} /> {-result.health} health
        </>,
      ),
    );
  result.lostItems.forEach((it, i) =>
    cost.push(
      row(
        `li${i}`,
        <>
          <ItemIcon id={it} size={26} />
          {db.items[it]?.name ?? it}
        </>,
      ),
    ),
  );
  result.lostUnits.forEach((u, i) =>
    cost.push(
      row(
        `lu${i}`,
        <>
          <UnitPortrait def={u} size={30} animate={false} />
          {db.units[u]?.name ?? u} leaves
        </>,
      ),
    ),
  );
  const ahead = result.omens ?? [];
  const nothing = got.length === 0 && cost.length === 0 && ahead.length === 0;
  return (
    <>
      <div className="event-outcome">
        {got.length > 0 && (
          <div className="hand-reward">
            <span className="hand-reward-k">You got</span>
            {got}
          </div>
        )}
        {cost.length > 0 && (
          <div className="hand-risk">
            <span className="hand-risk-k">It cost you</span>
            {cost}
          </div>
        )}
        {ahead.length > 0 && (
          <div className="hand-ahead">
            <span className="hand-ahead-k">On the road ahead</span>
            {ahead.map((o, i) => (
              <span key={i} className={`hand-reward-v ${omenGood(o) ? 'good' : 'bad'}`}>
                <b className="hand-bang" aria-hidden="true">
                  {omenGood(o) ? '+' : '!'}
                </b>
                {omenText(ctx, o)}
              </span>
            ))}
          </div>
        )}
        {nothing && empty && <p className="fe-effect">{empty}</p>}
      </div>
      {result.evolved?.map((u, i) => (
        <p key={`e${i}`} className="detour-note">
          <span className="detour-note-mark" aria-hidden="true">
            !
          </span>
          Your copies merge into {db.units[u]?.name ?? u}
        </p>
      ))}
    </>
  );
}
