/**
 * A detour's dialog (spec 0096): over the act map, in the fight event look (spec 0095): the "!" seal,
 * the story, then what you got and what it cost, and one way on.
 */
import { useGame } from '../store';
import { GainLoss } from './GainLoss';

export function DetourDialog() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'detour') return null;
  const { detour, result } = run.phase;
  const def = ctx.content.db.detours[detour];
  const db = ctx.content.db;
  // `{class}` in a story names the class of the unit that joined (a lost recruit), else a plain fighter.
  const joined = result.units[0] ?? result.evolved?.[0];
  const cls = joined ? db.traits[db.units[joined]?.class ?? '']?.name : undefined;
  const story = def?.story.replaceAll('{class}', cls ?? 'fighter');
  return (
    <div className="modal-backdrop fe-backdrop">
      <div
        className={`modal plate ornate fe-dialog detour-dialog ${def?.good ? 'good' : 'bad'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dt-title"
        aria-describedby="dt-story"
      >
        <div className="fe-seal" aria-hidden="true">
          !
        </div>
        <div className="fe-kind">A detour</div>
        <h2 id="dt-title" className="modal-title fe-title">
          {def?.title ?? 'A detour'}
        </h2>
        <p id="dt-story" className="fe-story">
          {story}
        </p>
        <GainLoss result={result} empty="Nothing gained, nothing lost." />
        <div className="fe-actions">
          <button className="btn primary" autoFocus onClick={() => dispatch({ type: 'leaveNode' })}>
            Go on
          </button>
        </div>
      </div>
    </div>
  );
}
