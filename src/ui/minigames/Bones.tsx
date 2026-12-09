import { Gold } from '../components/Icon';
import { useGame } from '../store';
import { useKeys } from './shared';
import './bones.css';

/** One face of the bone die (spec 0110): the gold and bones it adds. */
export interface BonesFace {
  readonly gold?: number;
  readonly bones?: number;
}

/** Where the marks sit on a 3 by 3 grid, by how many there are. */
const SPOTS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
};

/** A face in words, for screen readers and the rules. */
export function faceText(face: BonesFace): string {
  const parts = [
    face.gold ? `${face.gold} gold` : '',
    face.bones ? `${face.bones} bone${face.bones === 1 ? '' : 's'}` : '',
  ].filter(Boolean);
  return parts.join(' and ');
}

/** One face of the bone die: a coin for each gold, a bone for each bone; blank before the first roll. */
export function DieFace({ face, size = 96 }: { readonly face: BonesFace | null; readonly size?: number }) {
  const marks: ('gold' | 'bone')[] = face
    ? [...Array<'gold'>(face.gold ?? 0).fill('gold'), ...Array<'bone'>(face.bones ?? 0).fill('bone')]
    : [];
  const spots = SPOTS[marks.length] ?? [];
  return (
    <svg
      className="die"
      width={size}
      height={size}
      viewBox="0 0 60 60"
      role="img"
      aria-label={face ? faceText(face) : 'The die'}
    >
      <rect className="die-body" x="3" y="3" width="54" height="54" rx="10" />
      {marks.map((m, i) => {
        const [x, y] = spots[i] ?? [1, 1];
        const cx = 15 + x * 15;
        const cy = 15 + y * 15;
        return m === 'gold' ? (
          <circle key={i} className="die-coin" cx={cx} cy={cy} r="6" />
        ) : (
          <g key={i} className="die-bone" transform={`translate(${cx} ${cy}) rotate(-35)`}>
            <rect x="-6" y="-1.6" width="12" height="3.2" rx="1.2" />
            <circle cx="-6" cy="-2" r="2.3" />
            <circle cx="-6" cy="2" r="2.3" />
            <circle cx="6" cy="-2" r="2.3" />
            <circle cx="6" cy="2" r="2.3" />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Bones (spec 0110): roll the die, its gold goes in the pot and its bones pile up; stop any time and take
 * the pot. Too many bones lose it all; a full pot ends it. The faces come from the phase; each roll goes to
 * the core. The board draws from the run state alone: what the last roll added is read off its face.
 */
export function Bones({
  rolls,
  rolled,
  pot,
  bones,
}: {
  readonly rolls: readonly number[];
  readonly rolled: number;
  readonly pot: number;
  readonly bones: number;
}) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.bones;
  const at = rolled > 0 ? rolls[rolled - 1] : undefined;
  const face = at === undefined ? null : (cfg.faces[at] ?? null);
  const bust = bones >= cfg.bust;
  const shown = Math.min(pot, cfg.maxGold);
  const full = !bust && pot >= cfg.maxGold;
  // What the last roll added: the gold it put in (up to the cap) and the bones it laid down.
  const gained = face?.gold ? shown - Math.min(cfg.maxGold, pot - face.gold) : 0;
  const before = bones - (face?.bones ?? 0);
  const roll = (): void => void dispatch({ type: 'minigameStep', choice: 'roll' });
  const stop = (): void => {
    if (rolled > 0) dispatch({ type: 'minigameStep', choice: 'stop' });
  };
  useKeys((k) => {
    if (k === 'r' || k === ' ') roll();
    if (k === 's') stop();
  });
  const left = cfg.bust - bones;
  return (
    <div className={`panel-play bones-play ${bust ? 'is-bust' : ''} ${full ? 'is-full' : ''}`}>
      <div className="bones-table">
        <span key={rolled} className={`bones-die ${rolled > 0 ? 'rolled' : ''}`}>
          <DieFace face={face} />
        </span>
        <div className="bones-pot">
          <span className="bones-k">Pot</span>
          <span className="bones-gold">
            <Gold amount={shown} size={28} />
            {gained > 0 && (
              <span key={rolled} className="bones-float gain" aria-hidden="true">
                +{gained}
              </span>
            )}
          </span>
          <span className="bones-meter" aria-hidden="true">
            <span style={{ width: `${(100 * shown) / cfg.maxGold}%` }} />
          </span>
          <span className="bones-sub">{bust ? 'Lost' : full ? 'Full' : `of ${cfg.maxGold}`}</span>
        </div>
        <div className="bones-pot">
          <span className="bones-k">Bones</span>
          <div className="panel-tally" aria-label={`${bones} of ${cfg.bust} bones`}>
            {Array.from({ length: cfg.bust }, (_, i) => (
              <span
                key={i}
                className={`tally ${i < bones ? 'bust' : ''} ${i >= before && i < bones ? 'fresh' : ''}`}
              />
            ))}
          </div>
          <span className="bones-sub">{bust ? 'Bust' : `${cfg.bust} lose it`}</span>
        </div>
      </div>
      <p className="panel-status bones-status" aria-live="polite">
        {!face ? (
          'Roll to fill the pot.'
        ) : (
          <>
            {face.gold ? <span className="gain">+{face.gold} gold</span> : null}
            {face.gold && face.bones ? ', ' : null}
            {face.bones ? (
              <span className="loss">
                +{face.bones} bone{face.bones === 1 ? '' : 's'}
              </span>
            ) : null}
            {!bust && !full && left === 1 ? ' · one more bone loses the pot' : ''}
          </>
        )}
      </p>
      <div className="bones-faces" role="group" aria-label="The die's faces">
        <span className="bones-sub">The die</span>
        {cfg.faces.map((f, i) => (
          <span key={i} className={`bones-face ${i === at ? 'on' : ''}`} title={faceText(f)}>
            <DieFace face={f} size={34} />
          </span>
        ))}
      </div>
      <div className="minigame-actions">
        <button className="btn primary" onClick={roll} autoFocus>
          Roll (R)
        </button>
        <button className="btn" onClick={stop} disabled={rolled === 0}>
          Take <Gold amount={shown} size={16} /> (S)
        </button>
      </div>
    </div>
  );
}
