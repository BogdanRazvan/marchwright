import { useEffect, useState } from 'react';
import { audio, type AudioSettings } from '../../audio';

/**
 * The speaker (spec 0041): one click turns all sound off or on again (as M does). Volumes, and which
 * music plays, are in Settings (Esc).
 */
export function SoundControl() {
  const [s, setS] = useState<AudioSettings>(audio.settings);
  useEffect(() => audio.subscribe(setS), []);
  return (
    <button
      className={`snd-btn ${s.muted ? 'muted' : ''}`}
      aria-pressed={s.muted}
      aria-label={s.muted ? 'Sound off: turn it on (M)' : 'Sound on: turn it off (M)'}
      title={
        s.muted
          ? 'Sound off. Click or M to turn it on. Volumes in Settings (Esc).'
          : 'Sound on. Click or M to mute. Volumes in Settings (Esc).'
      }
      onClick={() => audio.set({ muted: !s.muted })}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        {s.muted ? (
          <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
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
  );
}
