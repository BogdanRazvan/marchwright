import { boardUnits, siegeGoesOn } from '../../core';
import type { CSSProperties } from 'react';
import { Gold, Icon } from '../components/Icon';
import { RarityRibbon, UnitPortrait, rarityVars } from '../components/info';
import { stars } from '../format';
import { useGame } from '../store';
import { useFitScreen } from '../fit';
import '../places.css';

/**
 * Between a siege's waves, or after its last (spec 0059 step 4): the waves held, what is banked, your
 * board's carried health and the next wave. Go on, or leave with what is banked. It opens as a dialog
 * over the act map with its choices as a hand of cards, like an event (spec 0090).
 */
export function SiegeScreen() {
  const { ctx, run, dispatch } = useGame();
  const fitRef = useFitScreen<HTMLDivElement>();
  if (!run || run.phase.kind !== 'siege') return null;
  const sg = run.phase;
  const db = ctx.content.db;
  const total = sg.waves.length;
  const goesOn = siegeGoesOn(sg);
  const next = goesOn ? (sg.waves[sg.wave] ?? []) : [];
  const nextGold = ctx.config.places.siege.waveGold[sg.wave] ?? 0;
  const units = boardUnits(run);
  const head = sg.lost
    ? 'The walls are breached.'
    : sg.wave >= total
      ? 'The siege is broken. Every wave fell before your walls.'
      : `Wave ${sg.wave} of ${total} is beaten back. The next is already forming.`;
  return (
    <div className="screen center event-screen event-overlay">
      <div
        ref={fitRef}
        className="event-card event-hand siege-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="siege-title"
      >
        <header className="event-top">
          <h1 id="siege-title">The Siege</h1>
          <p className="event-text">{head}</p>
        </header>
        <ol className="siege-waves" aria-label="Waves">
          {sg.waves.map((_, i) => (
            <li
              key={i}
              className={i < sg.wave ? 'held' : sg.lost && i === sg.wave ? 'fell' : ''}
              aria-label={`Wave ${i + 1}: ${i < sg.wave ? 'held' : sg.lost && i === sg.wave ? 'lost' : 'to come'}`}
            >
              {i + 1}
            </li>
          ))}
        </ol>
        <p className="place-note">
          {sg.lost ? 'You leave with ' : 'Banked: '}
          <Gold amount={sg.banked.gold} size={20} />
          {sg.banked.item ? ' and a combined item' : ''}
          {sg.lost ? ' (the last wave’s gold is lost)' : ''}.
        </p>
        <div className="place-row">
          {units.map((u) => {
            const fell = sg.fallen.includes(u.uid);
            const hp = fell ? 0 : (sg.health[u.uid] ?? 100);
            const d = db.units[u.def];
            return (
              <figure
                key={u.uid}
                className={`place-unit siege-unit ${fell ? 'fallen' : ''}`}
                style={rarityVars(u.def)}
              >
                <RarityRibbon def={u.def} />
                <UnitPortrait def={u.def} size={64} animate={false} />
                <figcaption>
                  <b>{d?.name}</b>
                  <span>{fell ? 'Fallen' : `${hp}% health`}</span>
                </figcaption>
                <span className="siege-hp" aria-hidden="true">
                  <span style={{ width: `${hp}%` }} />
                </span>
              </figure>
            );
          })}
        </div>
        {goesOn && (
          <>
            <p className="place-note">
              Wave {sg.wave + 1} (worth <Gold amount={nextGold} size={18} />
              {sg.wave + 1 === total ? ' and a combined item' : ''}):
            </p>
            <div className="place-row">
              {next.map((m, i) => (
                <figure key={i} className="place-unit" style={rarityVars(m.def)}>
                  <RarityRibbon def={m.def} />
                  <UnitPortrait def={m.def} size={56} animate={false} />
                  <figcaption>
                    <b>{db.units[m.def]?.name}</b>
                    <span>{stars(db.units[m.def]?.stars ?? 1)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </>
        )}
        {/* The choices as a hand of cards, like an event's (spec 0090): a click plays at once. */}
        <div className="hand-wrap">
          <div className="hand" role="group" aria-label="Your choices">
            {goesOn && (
              <div className="hand-slot" style={{ '--r': '-1deg', '--y': '3px' } as CSSProperties}>
                <button
                  type="button"
                  className="hand-card"
                  onClick={() => dispatch({ type: 'siegeChoose', choice: 'next' })}
                >
                  <span className="hand-face">
                    <span className="hand-kind">
                      <Icon name="swords" size={26} />
                      <span>Fight</span>
                    </span>
                    <b className="hand-title">Hold the walls</b>
                    <span className="hand-detail">Fight wave {sg.wave + 1}.</span>
                    <span className="hand-reward">
                      <span className="hand-reward-k">If you win</span>
                      <span className="hand-reward-v">
                        <Icon name="coin" size={20} className="hand-coin" />
                        {nextGold} gold{sg.wave + 1 === total ? ' and a combined item' : ''}
                      </span>
                    </span>
                    <span className="hand-risk">
                      <span className="hand-risk-k">If you lose</span>
                      <span className="hand-risk-v">
                        <b className="hand-bang" aria-hidden="true">
                          !
                        </b>
                        <span>Wave {sg.wave}’s gold is lost too.</span>
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            )}
            <div
              className="hand-slot"
              style={{ '--r': goesOn ? '1deg' : '0deg', '--y': '3px' } as CSSProperties}
            >
              <button
                type="button"
                className="hand-card"
                onClick={() => dispatch({ type: 'siegeChoose', choice: 'leave' })}
              >
                <span className="hand-face">
                  <span className="hand-kind">
                    <Icon name={goesOn ? 'close' : 'check'} size={26} />
                    <span>{goesOn ? 'Leave' : 'Collect'}</span>
                  </span>
                  <b className="hand-title">
                    {goesOn ? 'Leave with what is banked' : 'Collect and march on'}
                  </b>
                  <span className="hand-reward">
                    <span className="hand-reward-k">You get</span>
                    <span className="hand-reward-v">
                      <Icon name="coin" size={20} className="hand-coin" />
                      {sg.banked.gold} gold{sg.banked.item ? ' and a combined item' : ''}
                    </span>
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
