import { Gold } from '../components/Icon';
import { useGame } from '../store';
import { useKeys } from './shared';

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
 * the pot. Three bones lose it all; a pot of 10 ends it. The faces come from the phase; each roll goes to
 * the core.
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
  const roll = (): void => void dispatch({ type: 'minigameStep', choice: 'roll' });
  const stop = (): void => {
    if (rolled > 0) dispatch({ type: 'minigameStep', choice: 'stop' });
  };
  useKeys((k) => {
    if (k === 'r' || k === ' ') roll();
    if (k === 's') stop();
  });
  return (
    <div className="panel-play">
      <div className="bones-table">
        <span key={rolled} className="die-roll">
          <DieFace face={face} />
        </span>
        <div className="bones-pot">
          <span className="dim small">The pot</span>
          <Gold amount={pot} size={28} />
          <span className="dim small">pays up to {cfg.maxGold}</span>
        </div>
        <div className="bones-pot">
          <span className="dim small">Bones</span>
          <div className="panel-tally" aria-label={`${bones} of ${cfg.bust} bones`}>
            {Array.from({ length: cfg.bust }, (_, i) => (
              <span key={i} className={`tally ${i < bones ? 'bust' : ''}`} />
            ))}
          </div>
          <span className="dim small">{cfg.bust} lose the pot</span>
        </div>
      </div>
      <p className="panel-status" aria-live="polite">
        {face ? `Rolled ${faceText(face)}.` : 'Roll to start the pot.'}
      </p>
      <div className="minigame-actions">
        <button className="btn primary" onClick={roll} autoFocus>
          Roll (R)
        </button>
        <button className="btn" onClick={stop} disabled={rolled === 0}>
          Stop with <Gold amount={pot} size={16} /> (S)
        </button>
      </div>
    </div>
  );
}
