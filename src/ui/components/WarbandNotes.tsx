import { useGame } from '../store';
import { Icon } from './Icon';

/**
 * A unit away on a quest and the wounded (spec 0059 step 3), in one quiet line. Nothing when neither.
 */
export function WarbandNotes() {
  const { ctx, run } = useGame();
  if (!run) return null;
  const name = (def: string): string => ctx.content.db.units[def]?.name ?? def;
  const away = run.away;
  const wounded = run.units.filter((u) => u.wounded !== undefined);
  if (!away && wounded.length === 0) return null;
  const hp = -ctx.config.places.encounter.woundHpPct;
  return (
    <p className="warband-notes">
      {away && (
        <span>
          ⛺ <b>{name(away.unit.def)}</b> is away on a quest
          {away.due
            ? ' and waits for room in your warband'
            : ', back at the camp under the green ! on the map'}
          .
        </span>
      )}
      {wounded.map((u) => (
        <span key={u.uid}>
          <Icon name="wound" size={16} /> <b>{name(u.def)}</b> is wounded: {hp}% less health until it fights
          again or floor {u.wounded}.
        </span>
      ))}
    </p>
  );
}
