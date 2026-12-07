import { boardUnits, siegeGoesOn } from '../../core';
import { Gold } from '../components/Icon';
import { RarityRibbon, UnitPortrait, rarityVars } from '../components/info';
import { stars } from '../format';
import { useGame } from '../store';
import '../places.css';

/**
 * Between a siege's waves, or after its last (spec 0059 step 4): the waves held, what is banked, your
 * board's carried health and the next wave. Go on, or leave with what is banked.
 */
export function SiegeScreen() {
  const { ctx, run, dispatch } = useGame();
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
    <div className="screen center event-screen">
      <div className="event-card siege-card">
        <h1>The Siege</h1>
        <div className="event-rule" aria-hidden="true" />
        <p className="event-text">{head}</p>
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
        <div className="choices">
          {goesOn && (
            <button className="btn choice" onClick={() => dispatch({ type: 'siegeChoose', choice: 'next' })}>
              <span className="choice-mark" aria-hidden="true" />
              <span className="choice-label">
                Hold the walls: fight wave {sg.wave + 1}. Lose it, and wave {sg.wave}’s gold is lost too.
              </span>
            </button>
          )}
          <button
            className={`btn ${goesOn ? 'choice' : 'primary'}`}
            onClick={() => dispatch({ type: 'siegeChoose', choice: 'leave' })}
          >
            {goesOn && <span className="choice-mark" aria-hidden="true" />}
            <span className="choice-label">
              {goesOn ? 'Leave with what is banked' : 'Collect and march on'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
