/**
 * A detour's dialog (spec 0096): over the act map, in the fight event look (spec 0095): the "!" seal,
 * the story, then what you got and what it cost, and one way on.
 */
import type { ReactNode } from 'react';
import { formatMods } from '../format';
import { useGame } from '../store';
import { Icon } from './Icon';
import { ItemIcon, UnitPortrait } from './info';

export function DetourDialog() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'detour') return null;
  const { detour, result } = run.phase;
  const def = ctx.content.db.detours[detour];
  const db = ctx.content.db;
  // `{class}` in a story names the class of the unit that joined (a lost recruit), else a plain fighter.
  const joined = result.units[0] ?? result.evolved?.[0];
  const cls = joined ? db.traits[db.units[joined]?.class ?? '']?.name : undefined;
  const story = def?.story.replaceAll('{class}', cls ?? 'fighter');
  const got: ReactNode[] = [];
  const cost: ReactNode[] = [];
  if (result.gold > 0)
    got.push(
      <span key="gold" className="hand-reward-v">
        <Icon name="coin" size={20} className="hand-coin" />
        {result.gold} gold
      </span>,
    );
  if (result.health > 0)
    got.push(
      <span key="hp" className="hand-reward-v">
        <Icon name="heart" size={18} /> {result.health} health back
      </span>,
    );
  result.items.forEach((it, i) =>
    got.push(
      <span key={`i${i}`} className="hand-reward-v">
        <ItemIcon id={it} size={26} />
        {db.items[it]?.name ?? it}
      </span>,
    ),
  );
  result.units.forEach((u, i) =>
    got.push(
      <span key={`u${i}`} className="hand-reward-v">
        <UnitPortrait def={u} size={30} animate={false} />
        {db.units[u]?.name ?? u} joins you
      </span>,
    ),
  );
  if (result.stats)
    got.push(
      <span key="stats" className="hand-reward-v">
        <Icon name="banner" size={18} /> Your board: {formatMods(result.stats).join(', ')} for the next{' '}
        {ctx.config.run.blessingFights} fights
      </span>,
    );
  if (result.gold < 0)
    cost.push(
      <span key="gold" className="hand-reward-v">
        <Icon name="coin" size={20} className="hand-coin" />
        {-result.gold} gold
      </span>,
    );
  if (result.health < 0)
    cost.push(
      <span key="hp" className="hand-reward-v">
        <Icon name="heart" size={18} /> {-result.health} health
      </span>,
    );
  result.lostItems.forEach((it, i) =>
    cost.push(
      <span key={`li${i}`} className="hand-reward-v">
        <ItemIcon id={it} size={26} />
        {db.items[it]?.name ?? it}
      </span>,
    ),
  );
  result.lostUnits.forEach((u, i) =>
    cost.push(
      <span key={`lu${i}`} className="hand-reward-v">
        <UnitPortrait def={u} size={30} animate={false} />
        {db.units[u]?.name ?? u} leaves
      </span>,
    ),
  );
  return (
    <div className="modal-backdrop fe-backdrop">
      <div
        className={`modal plate ornate fe-dialog detour-dialog ${def?.good ? 'good' : 'bad'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dt-title"
        aria-describedby="dt-story"
      >
        <div className="fe-seal" aria-hidden="true">
          !
        </div>
        <div className="fe-kind">A detour</div>
        <h2 id="dt-title" className="modal-title fe-title">
          {def?.title ?? 'A detour'}
        </h2>
        <p id="dt-story" className="fe-story">
          {story}
        </p>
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
          {got.length === 0 && cost.length === 0 && (
            <p className="fe-effect">Nothing gained, nothing lost.</p>
          )}
        </div>
        {result.evolved?.map((u, i) => (
          <p key={`e${i}`} className="detour-note">
            <span className="detour-note-mark" aria-hidden="true">
              !
            </span>
            Your copies merge into {db.units[u]?.name ?? u}
          </p>
        ))}
        <div className="fe-actions">
          <button className="btn primary" autoFocus onClick={() => dispatch({ type: 'leaveNode' })}>
            Go on
          </button>
        </div>
      </div>
    </div>
  );
}
