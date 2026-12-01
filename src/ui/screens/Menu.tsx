/**
 * The game menu (spec 0042): Esc during a run pauses and opens it; the settings screen opens from it
 * or from the title. Everything on the settings screen takes effect at once and is remembered.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { audio, type AudioSettings } from '../../audio';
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
              Resume <kbd>Esc</kbd>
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
            Back <kbd>Esc</kbd>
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
        <Row label="Mute" hint="M mutes and unmutes anywhere">
          <Toggle label="Mute" on={a.muted} onChange={(v) => audio.set({ muted: v })} />
        </Row>

        <h3 className="set-section">Battle</h3>
        <Row label="Starting speed" hint="Change it any time in battle with 1, 2 and 4">
          <span className="speed-group" role="radiogroup" aria-label="Starting speed">
            {([1, 2, 4] as const).map((v) => (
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
        <Row label="Damage report open" hint="D shows and hides it in battle">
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

        <footer className="set-foot">
          <button className="btn" onClick={() => setSettings(DEFAULT_SETTINGS)}>
            Reset battle and display
          </button>
        </footer>
      </section>
    </div>
  );
}
