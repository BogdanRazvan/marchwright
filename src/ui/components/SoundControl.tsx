import { useEffect, useRef, useState } from 'react';
import { audio, type AudioSettings } from '../../audio';

/** The speaker button (spec 0041): volumes for music and effects, and a mute (also `M`). */
export function SoundControl() {
  const [s, setS] = useState<AudioSettings>(audio.settings);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => audio.subscribe(setS), []);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent): void => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);

  const slider = (label: string, key: 'master' | 'music' | 'sfx') => (
    <label className="snd-row">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={s[key]}
        onChange={(e) => audio.set({ [key]: Number(e.target.value) })}
      />
      <b>{Math.round(s[key] * 100)}</b>
    </label>
  );

  return (
    <div className="sound-control" ref={box}>
      <button
        className={`snd-btn ${s.muted ? 'muted' : ''}`}
        aria-label={s.muted ? 'Sound off. Open sound settings' : 'Open sound settings'}
        aria-expanded={open}
        title="Sound (M mutes)"
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {s.muted ? (
            <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path
              d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>
      {open && (
        <div className="snd-panel plate" role="dialog" aria-label="Sound">
          {slider('Volume', 'master')}
          {slider('Music', 'music')}
          {slider('Effects', 'sfx')}
          <label className="snd-row snd-mute">
            <input
              type="checkbox"
              checked={s.muted}
              onChange={(e) => audio.set({ muted: e.target.checked })}
            />
            <span>
              Mute <kbd>M</kbd>
            </span>
          </label>
        </div>
      )}
    </div>
  );
}
