import { useMemo, useState } from 'react';
import { actNodes, dailyOf, trialText, newRun, warlordDef, warlordText } from '../../core';
import { WarlordBanner } from '../components/WarlordBanner';
import { dayName, dayOf, nextDailyAt } from '../dailyScores';
import { DailyBoard } from '../components/DailyBoard';
import { getPlatform } from '../../platform';
import { roadPath } from '../mapRoads';
import { drawScenery } from '../mapScenery';
import { placeAt, sceneryInput, W0, H0 } from '../mapLand';
import { MapRoad, PaperPlace } from './MapScreen';
import { desktopWindow, onDesktop, showsTesting } from '../../platform/desktop';
import '../scenery.css';
import { useWindowFrame } from '../Stage';
import { useGame } from '../store';

/**
 * The title screen (spec 0079, option K of the title round): a real act map lies behind under a vellum
 * wash, and the menu is a road of the map's raised paper places joined by a dashed track.
 */

/** A spring map with a river (mapScenery's pickScene): the title always shows the same land. */
const TITLE_SEED = 3;

/** The act map behind the menu: land, roads and places, still and out of reach. */
function TitleMap() {
  const { ctx } = useGame();
  const view = useMemo(() => {
    const map = newRun(ctx, TITLE_SEED).map;
    const scene = drawScenery(sceneryInput(map, TITLE_SEED, 0, W0, H0));
    const nodes = actNodes(map);
    const roads = nodes.flatMap((n) =>
      n.next.flatMap((c) => {
        const child = map.nodes[c];
        return child
          ? [{ id: `${n.id}>${c}`, d: roadPath(placeAt(n, map, W0, H0), placeAt(child, map, W0, H0)) }]
          : [];
      }),
    );
    const places = nodes.map((n) => ({ ...n, at: placeAt(n, map, W0, H0) }));
    return { scene, roads, places };
  }, [ctx]);
  const box = `0 0 ${W0} ${H0}`;
  const cover = 'xMidYMid slice';
  return (
    <div
      className="map-screen has-land title-map"
      aria-hidden="true"
      data-season={view.scene.season}
      data-version={view.scene.version}
    >
      <svg
        className="map-land"
        viewBox={box}
        preserveAspectRatio={cover}
        dangerouslySetInnerHTML={{ __html: view.scene.land }}
      />
      <svg
        className="map-land map-woods"
        viewBox={box}
        preserveAspectRatio={cover}
        dangerouslySetInnerHTML={{ __html: view.scene.woods }}
      />
      <svg className="map-road act-road" viewBox={box} preserveAspectRatio={cover}>
        {view.roads.map((r) => (
          <MapRoad key={r.id} d={r.d} className="map-edge" />
        ))}
        {view.places.map((n) => (
          <g key={n.id} transform={`translate(${n.at.x},${n.at.y})`} className={`map-node ${n.type}`}>
            <PaperPlace id={n.id} type={n.type} r={n.type === 'boss' ? 46 : 30} raised={false} still />
          </g>
        ))}
      </svg>
      <div className="title-wash" />
    </div>
  );
}

/** Line icons for the menu places, on a 24 grid. */
const GLYPH = {
  flag: 'M6 21V3M6 4h12l-3 4 3 4H6',
  dawn: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 8V4M5 11L3 9M19 11l2-2',
  book: 'M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z',
  scales: 'M12 3v18M7 21h10M4 7h16M4 7l-3 6h6zM20 7l-3 6h6z',
  glass: 'M6 3h12M6 21h12M7 3c0 6 10 5 10 9s-10 3-10 9M17 3c0 6-10 5-10 9s10 3 10 9',
  day: 'M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5M9 15.5l2 2 4-4',
  door: 'M5 21V3h9v18M3 21h18M11 12h.01M17 9l3 3-3 3M14 12h6',
  gear: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
} as const;

/** One menu place: a raised paper place with its own tint and icon, its name on a paper label under it. */
function MenuPlace({
  id,
  name,
  sub,
  color,
  glyph,
  big = false,
  here = false,
  onClick,
  autoFocus = false,
}: {
  id: string;
  name: string;
  sub?: string;
  color: string;
  glyph: keyof typeof GLYPH;
  big?: boolean;
  here?: boolean;
  onClick: () => void;
  autoFocus?: boolean;
}) {
  const r = 40;
  const s = (r * 0.44) / 12;
  return (
    <button
      type="button"
      className={`title-place ${big ? 'big' : ''}`}
      onClick={onClick}
      autoFocus={autoFocus}
    >
      {here && <span className="title-here" aria-hidden="true" />}
      <svg className="title-seal" viewBox="-56 -56 112 112" aria-hidden="true">
        <PaperPlace id={id} type="battle" r={r} raised still color={color}>
          <path className="title-glyph" d={GLYPH[glyph]} transform={`scale(${s}) translate(-12 -12)`} />
        </PaperPlace>
      </svg>
      <span className="title-place-name">{name}</span>
      {sub && <span className="title-place-sub">{sub}</span>}
    </button>
  );
}

/** Which trial the next run starts at (spec 0162): the twist it adds, and the ones it keeps. */
function TrialPicker() {
  const { ctx, trial, chooseTrial } = useGame();
  const { unlocked, chosen } = trial;
  const names = ctx.config.trials.map((a) => a.name);
  return (
    <div className="trial-pick" role="group" aria-label="Trial">
      <div className="trial-row">
        <button
          type="button"
          className="btn"
          aria-label="Lower trial"
          disabled={chosen === 0}
          onClick={() => chooseTrial(chosen - 1)}
        >
          −
        </button>
        <b aria-live="polite">{chosen === 0 ? 'Trial 0' : `Trial ${chosen}: ${names[chosen - 1] ?? ''}`}</b>
        <button
          type="button"
          className="btn"
          aria-label="Higher trial"
          disabled={chosen === unlocked}
          onClick={() => chooseTrial(chosen + 1)}
        >
          +
        </button>
      </div>
      <p className="trial-text">
        {chosen === 0 ? 'The normal game, with no twists.' : trialText(ctx, chosen)}
      </p>
      {chosen > 1 && (
        <ul className="trial-kept" aria-label="Also in this run">
          {names.slice(0, chosen - 1).map((name, i) => (
            <li key={name} title={trialText(ctx, i + 1)}>
              {name}
            </li>
          ))}
        </ul>
      )}
      {unlocked < names.length && (
        <p className="dim small">
          Win Trial {unlocked} to open Trial {unlocked + 1}.
        </p>
      )}
    </div>
  );
}

/** The day's run (spec 0164): who leads it, your scores, and the way in. */
function DailyPanel({ close }: { close: () => void }) {
  const { ctx, dailySave, dailyScores, startDaily, continueDaily } = useGame();
  const [day] = useState(() => dayOf(getPlatform().now()));
  const { warlord } = dailyOf(ctx, day);
  const { boon, price } = warlordText(ctx, warlord);
  const mine = dailyScores[day];
  const past = Object.entries(dailyScores)
    .filter(([d, s]) => d !== day && s.best !== null)
    .slice(0, 5);
  return (
    <div className="title-confirm daily-panel" role="dialog" aria-label="Daily run">
      <div>
        <div className="daily-head">
          <WarlordBanner id={warlord} size={92} />
          <div>
            <h2>Daily run, {dayName(day)}</h2>
            <p>Led by {warlordDef(ctx.config, warlord)?.name}</p>
            <p className="warlord-boon">{boon}</p>
            <p className="warlord-price">{price}</p>
          </div>
        </div>
        <p>
          The same map, recruits and fights for everyone today. Your first try goes on the Steam table; try
          again as often as you like for your own best. Your own run stays saved. The next daily starts at{' '}
          {nextDailyAt(getPlatform().now())}.
        </p>
        <p className="daily-best">
          {mine && mine.best !== null ? (
            <>
              Best today: <b>{mine.best}</b> · {mine.tries} {mine.tries === 1 ? 'try' : 'tries'}
            </>
          ) : (
            'No score yet today.'
          )}
        </p>
        {past.length > 0 && (
          <ul className="trial-kept" aria-label="Earlier days">
            {past.map(([d, s]) => (
              <li key={d}>
                {dayName(d)}: {s.best}
              </li>
            ))}
          </ul>
        )}
        {dailySave !== null && (
          <p className="dim small">Starting a new try ends the unfinished one with the score it has now.</p>
        )}
        <div className="title-confirm-row">
          {dailySave !== null && (
            <button type="button" className="btn primary" autoFocus onClick={() => continueDaily()}>
              {dailySave === day ? 'Continue' : `Finish ${dayName(dailySave)}`}
            </button>
          )}
          <button
            type="button"
            className={`btn ${dailySave === null ? 'primary' : 'danger'}`}
            autoFocus={dailySave === null}
            onClick={() => startDaily(day)}
          >
            {dailySave === day ? 'Start over' : mine ? 'Try again' : 'Begin'}
          </button>
          <button type="button" className="btn" onClick={close}>
            Back
          </button>
        </div>
      </div>
      <DailyBoard day={day} mine={mine} />
    </div>
  );
}

export function TitleScreen() {
  const { hasSave, notice, startNew, continueRun, setOverlay, trial, dailySave } = useGame();
  const [seed, setSeed] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [daily, setDaily] = useState(false);
  // The map fills the whole game frame, past the 16:9 stage (spec 0082).
  const frame = useWindowFrame();
  const parsed = seed.trim() === '' ? undefined : Number.parseInt(seed, 10);
  const seedOk = parsed === undefined || (Number.isFinite(parsed) && parsed >= 0);
  const begin = (): void => {
    if (seedOk) startNew(parsed);
  };
  return (
    <div className="title-screen title-k" style={frame}>
      <TitleMap />
      <header className="title-plaque">
        <h1 className="title">Marchwright</h1>
        {notice && <p className="title-notice">{notice}</p>}
      </header>
      <nav className={`title-road ${onDesktop() ? 'with-quit' : ''}`} aria-label="Main menu">
        <svg className="title-track" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M40 70 C 180 10, 260 120, 400 60 S 640 20, 760 70 S 900 110, 960 60" />
        </svg>
        {hasSave && (
          <MenuPlace
            id="t-continue"
            name="Continue"
            sub="Your saved run"
            color="#d9a441"
            glyph="flag"
            big
            here
            autoFocus
            onClick={() => continueRun()}
          />
        )}
        <MenuPlace
          id="t-new"
          name="New run"
          {...(parsed !== undefined ? { sub: `Seed ${parsed}` } : {})}
          color="#d0643a"
          glyph="dawn"
          big={!hasSave}
          autoFocus={!hasSave}
          onClick={() => {
            setDaily(false);
            if (hasSave || trial.unlocked > 0) setConfirm(true);
            else begin();
          }}
        />
        <MenuPlace
          id="t-daily"
          name="Daily run"
          {...(dailySave !== null ? { sub: 'Under way' } : {})}
          color="#5fa8a0"
          glyph="day"
          onClick={() => {
            setConfirm(false);
            setDaily(true);
          }}
        />
        <MenuPlace
          id="t-library"
          name="Character library"
          color="#7f9bb5"
          glyph="book"
          onClick={() => setOverlay('library')}
        />
        {showsTesting() && (
          <MenuPlace
            id="t-testing"
            name="Testing area"
            color="#6fb36a"
            glyph="scales"
            onClick={() => {
              // Opening the testing area starts on Places; coming back from a practice fight keeps Fights.
              useGame.setState({ testingTab: 'places' });
              setOverlay('testing');
            }}
          />
        )}
        <MenuPlace
          id="t-history"
          name="Run history"
          color="#8c7bb8"
          glyph="glass"
          onClick={() => setOverlay('history')}
        />
        <MenuPlace
          id="t-settings"
          name="Settings"
          color="#b3a688"
          glyph="gear"
          onClick={() => setOverlay('settings')}
        />
        {onDesktop() && (
          <MenuPlace
            id="t-quit"
            name="Quit"
            color="#a8705f"
            glyph="door"
            onClick={() => desktopWindow('quit')}
          />
        )}
      </nav>
      {daily && <DailyPanel close={() => setDaily(false)} />}
      {confirm && (
        <div className="title-confirm" role="alertdialog" aria-label="Start a new run">
          {hasSave && <p>Start a new run? Your saved run is replaced.</p>}
          {trial.unlocked > 0 && <TrialPicker />}
          <div className="title-confirm-row">
            <button
              type="button"
              className={`btn ${hasSave ? 'danger' : 'primary'}`}
              disabled={!seedOk}
              onClick={begin}
              autoFocus
            >
              {hasSave ? 'Yes, start fresh' : 'Begin'}
            </button>
            <button type="button" className="btn" onClick={() => setConfirm(false)}>
              {hasSave ? 'Keep my run' : 'Back'}
            </button>
          </div>
        </div>
      )}
      <label className="title-seed">
        <span>Seed for a new run</span>
        <input
          value={seed}
          inputMode="numeric"
          onChange={(e) => setSeed(e.target.value.replace(/[^0-9]/g, ''))}
          placeholder="random"
          aria-label="Seed for a new run, optional"
        />
      </label>
    </div>
  );
}
