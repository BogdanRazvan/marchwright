/**
 * The UI's small icon set: authored SVG, one 24-unit grid, filled shapes with an ink outline so
 * they read on leather and on parchment alike. Colour comes from `currentColor`.
 */
export type IconName =
  | 'heart'
  | 'coin'
  | 'token'
  | 'reroll'
  | 'check'
  | 'copy'
  | 'book'
  | 'banner'
  | 'swords'
  | 'close'
  | 'lock'
  | 'unlock'
  | 'wound';

const INK = '#16140f';

function glyph(name: IconName) {
  switch (name) {
    case 'heart':
      return (
        <path
          d="M12 20.5c-.4 0-7.6-4.6-9-9.2C1.9 7.8 4 4.6 7.2 4.6c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.2 0 5.3 3.2 4.2 6.7-1.4 4.6-8.6 9.2-9 9.2z"
          fill="currentColor"
          stroke={INK}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      );
    case 'coin':
      return (
        <>
          <circle cx="12" cy="12" r="9.2" fill="currentColor" stroke={INK} strokeWidth="1.4" />
          <circle cx="12" cy="12" r="6.2" fill="none" stroke={INK} strokeOpacity="0.45" strokeWidth="1.2" />
          <path
            d="M12 8.2l1.2 2.6 2.6 1.2-2.6 1.2L12 15.8l-1.2-2.6L8.2 12l2.6-1.2z"
            fill={INK}
            fillOpacity="0.5"
          />
        </>
      );
    case 'token':
      return (
        <>
          <path
            d="M12 2.5l7.5 4.2v8.6L12 21.5l-7.5-6.2V6.7z"
            fill="currentColor"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M12 6.5l3.8 2.2v5L12 17l-3.8-3.3v-5z" fill={INK} fillOpacity="0.28" />
        </>
      );
    case 'lock':
    case 'unlock':
      return (
        <>
          <path
            d={name === 'lock' ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V8a4 4 0 0 1 7.6-1.7'}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <rect
            x="5.5"
            y="11"
            width="13"
            height="9.5"
            rx="2"
            fill="currentColor"
            stroke={INK}
            strokeWidth="1.4"
          />
          <circle cx="12" cy="15.6" r="1.5" fill={INK} fillOpacity="0.55" />
        </>
      );
    case 'reroll':
      return (
        <path
          d="M18.4 9.2A7 7 0 0 0 5.6 8M5.6 14.8a7 7 0 0 0 12.8 1.2M5 4.5v4h4M19 19.5v-4h-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'check':
      return (
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'copy':
      return (
        <>
          <rect
            x="8"
            y="8"
            width="11"
            height="12"
            rx="1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M5 15.5V5.5A1.5 1.5 0 0 1 6.5 4H15" fill="none" stroke="currentColor" strokeWidth="2" />
        </>
      );
    case 'book':
      return (
        <path
          d="M4 5.5C7 4.2 9.6 4.4 12 6c2.4-1.6 5-1.8 8-.5v13c-3-1.3-5.6-1.1-8 .5-2.4-1.6-5-1.8-8-.5zM12 6v13"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      );
    case 'banner':
      return (
        <path
          d="M6 21V3.5M6 4.5h12l-2.6 4 2.6 4H6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'swords':
      return (
        <path
          d="M4 4l9.5 9.5M4 4v3.2l8.7 8.7M4 4h3.2l8.7 8.7M20 4l-6 6M20 4v3.2l-3.8 3.8M20 4h-3.2l-3.8 3.8M6.5 17.5l-2 2M17.5 17.5l2 2M8 15l1 1M16 15l-1 1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      );
    case 'wound':
      // A red cross: a wound, or the risk of one (a lost duel).
      return (
        <path
          d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z"
          fill="#b3261e"
          stroke={INK}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      );
    case 'close':
      return (
        <path
          d="M6.5 6.5l11 11M17.5 6.5l-11 11"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      );
  }
}

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={`icon ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {glyph(name)}
    </svg>
  );
}

/** Gold amount with the coin mark. */
export function Gold({ amount, size = 18 }: { amount: number | string; size?: number }) {
  return (
    <span className="gold-amt">
      <Icon name="coin" size={size} />
      {amount}
    </span>
  );
}
