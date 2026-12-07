/**
 * The game menu (spec 0042): Esc during a run pauses and opens it; the settings screen opens from it
 * or from the title. Everything on the settings screen takes effect at once and is remembered.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { audio, type AudioSettings } from '../../audio';
import {
  bindKey,
  clashes,
  KEY_ACTIONS,
  KEY_GROUPS,
  keyLabel,
  keyOf,
  resetKeys,
  useKeys,
  DEFAULT_KEYS,
  type KeyAction,
} from '../keys';
import { ASPECTS, frameIn, resolutionSize, type Resolution } from '../../render3d/graphics';
import { DEFAULT_SETTINGS, setSettings, useSettings } from '../settings';
import { useWindowFrame } from '../Stage';
import { useGame } from '../store';

/** The pause menu over a run. */
export function GameMenu() {
  const { setOverlay, toTitle, abandonRun } = useGame();
  const [confirm, setConfirm] = useState(false);
  // The whole window, past the stage's letterbox (screens that fill it are dimmed too).
  const frame = useWindowFrame();
  return (
    <div className="menu-backdrop" style={frame} role="presentation" onClick={() => setOverlay(null)}>
      <nav className="game-menu plate" aria-label="Game menu" onClick={(e) => e.stopPropagation()}>
        <h2 className="menu-title">Paused</h2>
        {!confirm ? (
          <>
            <button className="btn primary menu-btn" autoFocus onClick={() => setOverlay(null)}>
              Resume
            </button>
            <button className="btn menu-btn" onClick={() => setOverlay('settings')}>
              Settings
            </button>
            <button className="btn menu-btn" onClick={() => setOverlay('library')}>
              Character library
            </button>
            <button className="btn menu-btn" onClick={() => setOverlay('recipes')}>
              Item recipes
            </button>
            <button className="btn menu-btn" onClick={() => setOverlay('history')}>
              Run history
            </button>
            <button
              className="btn menu-btn"
              onClick={toTitle}
              title="Your run is saved: Continue picks it up"
            >
              Main menu
            </button>
            <button className="btn menu-btn danger" onClick={() => setConfirm(true)}>
              Abandon run
            </button>
            <p className="dim small menu-note">Your run saves after every step.</p>
          </>
        ) : (
          <>
            <p className="menu-warn">Abandon this run? It can't be continued afterwards.</p>
            <button className="btn menu-btn danger" autoFocus onClick={() => void abandonRun()}>
              Yes, abandon it
            </button>
            <button className="btn menu-btn" onClick={() => setConfirm(false)}>
              Keep playing
            </button>
          </>
        )}
      </nav>
    </div>
  );
}

function useAudioSettings(): AudioSettings {
  const [s, setS] = useState(audio.settings);
  useEffect(() => audio.subscribe(setS), []);
  return s;
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="set-row">
      <div className="set-label">
        <span>{label}</span>
        {hint && <span className="dim small">{hint}</span>}
      </div>
      <div className="set-control">{children}</div>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      className={`set-toggle ${on ? 'on' : ''}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
    >
      <i />
      <span>{on ? 'On' : 'Off'}</span>
    </button>
  );
}

function Volume({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <span className="set-volume">
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <b>{Math.round(value * 100)}</b>
    </span>
  );
}

/** The settings screen: sound, battle and display. */
export function SettingsScreen() {
  const { run, setOverlay } = useGame();
  const s = useSettings();
  const a = useAudioSettings();
  const [full, setFull] = useState(() => document.fullscreenElement !== null);
  useEffect(() => {
    const on = (): void => setFull(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const back = (): void => setOverlay(run ? 'menu' : null);
  const frame = useWindowFrame();
  return (
    <div className="menu-backdrop" style={frame} role="presentation" onClick={back}>
      <section
        className="settings plate"
        role="dialog"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="set-head">
          <h2 id="settings-title" className="menu-title">
            Settings
          </h2>
          <button className="btn" onClick={back}>
            Back
          </button>
        </header>

        <h3 className="set-section">Sound</h3>
        <Row label="Volume">
          <Volume label="Volume" value={a.master} onChange={(v) => audio.set({ master: v })} />
        </Row>
        <Row label="Music">
          <Volume label="Music" value={a.music} onChange={(v) => audio.set({ music: v })} />
        </Row>
        <Row label="Effects">
          <Volume label="Effects" value={a.sfx} onChange={(v) => audio.set({ sfx: v })} />
        </Row>
        <Row label="Which music" hint="Fights only, the calm music outside fights only, or both">
          <span className="speed-group" role="radiogroup" aria-label="Which music">
            {(
              [
                ['both', 'Both'],
                ['fight', 'Fights only'],
                ['calm', 'Calm only'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                className={`seg ${a.musicMode === v ? 'on' : ''}`}
                role="radio"
                aria-checked={a.musicMode === v}
                onClick={() => audio.set({ musicMode: v })}
              >
                {label}
              </button>
            ))}
          </span>
        </Row>
        <Row label="Mute">
          <Toggle label="Mute" on={a.muted} onChange={(v) => audio.set({ muted: v })} />
        </Row>

        <h3 className="set-section">Battle</h3>
        <Row label="Starting speed" hint="Change it any time in battle">
          <span className="speed-group" role="radiogroup" aria-label="Starting speed">
            {([1, 4] as const).map((v) => (
              <button
                key={v}
                className={`seg ${s.battleSpeed === v ? 'on' : ''}`}
                role="radio"
                aria-checked={s.battleSpeed === v}
                onClick={() => setSettings({ battleSpeed: v })}
              >
                {v}×
              </button>
            ))}
          </span>
        </Row>
        <Row label="Continue on its own" hint={`After a fight, move on after ${s.autoContinueSec} seconds`}>
          <Toggle
            label="Continue on its own"
            on={s.autoContinue}
            onChange={(v) => setSettings({ autoContinue: v })}
          />
        </Row>
        {s.autoContinue && (
          <Row label="Wait before moving on">
            <span className="set-volume">
              <input
                type="range"
                min={2}
                max={15}
                step={1}
                value={s.autoContinueSec}
                aria-label="Seconds before moving on"
                onChange={(e) => setSettings({ autoContinueSec: Number(e.target.value) })}
              />
              <b>{s.autoContinueSec}s</b>
            </span>
          </Row>
        )}
        <Row label="Damage report open" hint="Show or hide it any time in battle">
          <Toggle
            label="Damage report open"
            on={s.showDamageReport}
            onChange={(v) => setSettings({ showDamageReport: v })}
          />
        </Row>

        <h3 className="set-section">Display</h3>
        <Row label="Damage numbers">
          <Toggle
            label="Damage numbers"
            on={s.damageNumbers}
            onChange={(v) => setSettings({ damageNumbers: v })}
          />
        </Row>
        <Row label="Screen shake">
          <Toggle label="Screen shake" on={s.screenShake} onChange={(v) => setSettings({ screenShake: v })} />
        </Row>
        <Row label="Fullscreen">
          <Toggle
            label="Fullscreen"
            on={full}
            onChange={(v) => {
              if (v) void document.documentElement.requestFullscreen?.();
              else if (document.fullscreenElement) void document.exitFullscreen();
            }}
          />
        </Row>

        <h3 className="set-section">Graphics</h3>
        <Row
          label="Quality"
          hint="Auto lowers the detail when frames slow down and raises it again when they recover"
        >
          <Seg
            label="Quality"
            value={s.quality}
            options={[
              ['auto', 'Auto'],
              ['low', 'Low'],
              ['medium', 'Medium'],
              ['high', 'High'],
            ]}
            onChange={(v) => setSettings({ quality: v })}
          />
        </Row>
        <Row label="Resolution" hint={resolutionHint(s.resolution)}>
          <select
            className="set-select"
            aria-label="Resolution"
            value={s.resolution}
            onChange={(e) => setSettings({ resolution: e.target.value })}
          >
            <option value="window">Window</option>
            {ASPECTS.map((a) => (
              <optgroup key={a.name} label={a.name}>
                {a.sizes.map(([w, h]) => (
                  <option key={`${w}x${h}`} value={`${w}x${h}`}>
                    {w} × {h} ({a.name})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Row>
        <Row
          label="Render scale"
          hint="Lower draws fewer pixels: smoother on a weak machine, softer to look at"
        >
          <Seg
            label="Render scale"
            value={s.resolutionScale}
            options={[
              [0.5, '50%'],
              [0.75, '75%'],
              [1, '100%'],
            ]}
            onChange={(v) => setSettings({ resolutionScale: v })}
          />
        </Row>
        <Row label="Frame cap" hint="A cap saves battery and keeps a laptop cool">
          <Seg
            label="Frame cap"
            value={s.frameCap}
            options={[
              [30, '30'],
              [60, '60'],
              [0, 'Off'],
            ]}
            onChange={(v) => setSettings({ frameCap: v })}
          />
        </Row>
        <Row
          label="Director camera"
          hint="The camera sweeps in, leans toward big spells and slows the final blow; any drag or wheel takes it back"
        >
          <Toggle
            label="Director camera"
            on={s.directorCamera}
            onChange={(v) => setSettings({ directorCamera: v })}
          />
        </Row>
        <Row
          label="Reduce motion"
          hint="Less shake, no hit pauses, fewer particles, plain fades between screens"
        >
          <Toggle
            label="Reduce motion"
            on={s.reduceMotion}
            onChange={(v) => setSettings({ reduceMotion: v })}
          />
        </Row>

        <Shortcuts />

        <footer className="set-foot">
          <button className="btn" onClick={() => setSettings(DEFAULT_SETTINGS)}>
            Reset battle, display and graphics
          </button>
        </footer>
      </section>
    </div>
  );
}

/** A segmented single choice (a radio group of buttons). */
function Seg<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  return (
    <span className="speed-group" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button
          key={String(v)}
          className={`seg ${value === v ? 'on' : ''}`}
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
        >
          {text}
        </button>
      ))}
    </span>
  );
}

/**
 * Shortcuts (spec 0080): every game key, rebindable. Click a key, then press the new one; Esc cancels.
 * A key another action in the same place already uses swaps with it, so no two ever clash.
 */
function Shortcuts() {
  const keys = useKeys();
  const [listen, setListen] = useState<KeyAction | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!listen) return;
    const onKey = (e: KeyboardEvent): void => {
      // Take the press before the game's own keys (and Esc closing the settings) see it.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Escape') {
        setListen(null);
        return;
      }
      const k = keyOf(e);
      if (!k) {
        setNote(`${e.key} can't be a shortcut.`);
        return;
      }
      const label = KEY_ACTIONS.find((a) => a.id === listen)?.label ?? listen;
      const was = keys[listen];
      const clash = clashes(listen, k, keys)[0];
      const other = KEY_ACTIONS.find((a) => a.id === clash);
      bindKey(listen, k);
      setNote(
        other && was !== k
          ? `${label} is now ${keyLabel(k)}; ${other.label} moved to ${keyLabel(was)}.`
          : `${label} is now ${keyLabel(k)}.`,
      );
      setListen(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listen, keys]);
  const changed = KEY_ACTIONS.some((a) => keys[a.id] !== DEFAULT_KEYS[a.id]);
  return (
    <>
      <h3 className="set-section">Shortcuts</h3>
      <p className="dim small set-keys-note" role="status">
        {note ?? 'Click a key, then press the new one. Esc always goes back.'}
      </p>
      {KEY_GROUPS.map((g) => (
        <div key={g} className="set-keys">
          <h4 className="set-keys-group">{g}</h4>
          {KEY_ACTIONS.filter((a) => a.group === g).map((a) => (
            <Row key={a.id} label={a.label}>
              <button
                className={`set-key ${listen === a.id ? 'listening' : ''}`}
                aria-label={`${a.label}: ${keyLabel(keys[a.id])}. Change`}
                onClick={() => {
                  setNote(null);
                  setListen(listen === a.id ? null : a.id);
                }}
              >
                {listen === a.id ? 'Press a key…' : keyLabel(keys[a.id])}
              </button>
            </Row>
          ))}
        </div>
      ))}
      <div className="set-keys-reset">
        <button
          className="btn"
          disabled={!changed}
          onClick={() => {
            resetKeys();
            setNote('Shortcuts are back to their defaults.');
          }}
        >
          Reset shortcuts
        </button>
      </div>
    </>
  );
}

/** What the chosen resolution means on this screen (specs 0081, 0082). */
function resolutionHint(id: Resolution): string {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(window.innerWidth * dpr);
  const wh = Math.round(window.innerHeight * dpr);
  const r = resolutionSize(id);
  if (!r) return `The game draws at your window's own pixels (${w} × ${wh} now)`;
  const f = frameIn(window.innerWidth, window.innerHeight, id);
  const bars =
    f.h < window.innerHeight - 1
      ? ', with bars above and below'
      : f.w < window.innerWidth - 1
        ? ', with bars at the sides'
        : '';
  const fh = Math.round(f.h * dpr);
  const how =
    r.h > fh ? 'scaled down: sharper, heavier' : r.h < fh ? 'scaled up: lighter, softer' : 'pixel for pixel';
  return `Your window is ${w} × ${wh}: drawn at ${r.w} × ${r.h}, ${how}${bars}`;
}
