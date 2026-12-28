import { describe, maxBoard, traitLevel, traitsOf, type TraitDef, type UnitId } from '../../core';
import { assetUrl } from '../../assets/manifest';
import { UnitPortrait } from '../components/info';
import { MarkedText } from '../components/SkillText';
import { activationRule, formatMods, thresholdLabel } from '../format';
import { useGame } from '../store';
import { factionColors, palette } from '../theme';

/**
 * Faction library: every faction with its activation rule, a count ladder showing
 * exactly which board counts switch it on, each tier's effect, and its units.
 */
export function FactionLibrary({ onPickUnit }: { onPickUnit: (id: UnitId) => void }) {
  const { ctx } = useGame();
  const traits = Object.values(ctx.content.db.traits).filter((t) => !t.id.startsWith('t_'));
  const factions = traits.filter((t) => t.kind === 'faction');
  const gods = traits.filter((t) => t.kind === 'god');
  return (
    <div className="fl">
      <p className="head-note">
        A faction counts distinct lines on your board, and a unit and its evolution count once. Each faction
        switches on at its own counts, and the highest tier you reach applies.
      </p>
      <div className="fl-grid">
        {factions.map((t) => (
          <TraitCard key={t.id} t={t} onPickUnit={onPickUnit} />
        ))}
      </div>
      <h3 className="fl-gods">The gods</h3>
      <p className="head-note">
        Two of them, drawn at random, can appear in a run. From act 2, an event lets one choose a 3★ unit of
        yours for gold. The unit keeps its faction and its class, and a god grows with each unit it has chosen
        on your board.
      </p>
      <div className="fl-grid">
        {gods.map((t) => (
          <TraitCard key={t.id} t={t} onPickUnit={onPickUnit} />
        ))}
      </div>
    </div>
  );
}

function TraitCard({
  t,
  onPickUnit,
  compact = false,
}: {
  t: TraitDef;
  onPickUnit: (id: UnitId) => void;
  compact?: boolean;
}) {
  const { ctx } = useGame();
  const color = factionColors[t.id] ?? palette.gold;
  const most = maxBoard(ctx);
  const members = Object.values(ctx.content.db.units)
    .filter((u) => u.pool === 'player' && traitsOf(u).includes(t.id))
    .sort((a, b) => a.stars - b.stars || a.cost - b.cost || a.name.localeCompare(b.name));
  const commons = members.filter((u) => u.stars === 1);
  const evolved = members.filter((u) => u.stars > 1);
  return (
    <section className="fl-card plate" style={{ '--tc': color } as React.CSSProperties}>
      <header className="fl-head">
        <img src={assetUrl('trait', t.id)} width={56} height={56} alt="" draggable={false} />
        <div>
          <h3>{t.name}</h3>
          <div className="fl-rule">{t.kind === 'god' ? '1, 2 or 3 chosen units' : activationRule(t)}</div>
        </div>
      </header>
      {t.blurb && <p className="fl-blurb">{t.blurb}</p>}
      {t.kind !== 'god' && (
        <div className="fl-ladder" aria-label="Units on the board that switch it on">
          {Array.from({ length: most }, (_, i) => {
            const n = i + 1;
            const lvl = traitLevel(t, n);
            return (
              <span
                key={n}
                className={`fl-step ${lvl >= 0 ? 'on' : ''}`}
                style={{ '--lv': String((lvl + 1) / t.thresholds.length) } as React.CSSProperties}
                title={lvl >= 0 ? `${n} units: tier ${lvl + 1}` : `${n} units: inactive`}
              >
                {n}
              </span>
            );
          })}
        </div>
      )}
      <div className="fl-tiers">
        {t.thresholds.map((th) => {
          const mods = formatMods(th.stats ?? {});
          const text = describe(th.description, th, 'triggers', {
            level: 1,
            ailments: ctx.config.ailments,
          });
          return (
            <div key={th.count} className="fl-tier">
              <span className={`fl-count ${th.match === 'exactly' ? 'exact' : ''}`}>
                {thresholdLabel(th)}
              </span>
              <div>
                <MarkedText line={text} />
                <div className="dim small" hidden={t.kind === 'god'}>
                  {th.appliesTo === 'allAllies' ? 'All allies' : `${t.name} units only`}
                  {mods.length > 0 && !/\d/.test(th.description + text) && ` · ${mods.join(', ')}`}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!compact && t.kind !== 'god' && (
        <div className="fl-members">
          <div className="dim small">
            {commons.length} recruitable 1-star unit{commons.length === 1 ? '' : 's'}, {evolved.length}{' '}
            evolved unit{evolved.length === 1 ? '' : 's'}
          </div>
          <div className="fl-units">
            {commons.map((u) => (
              <button key={u.id} className="fl-unit" title={u.name} onClick={() => onPickUnit(u.id)}>
                <UnitPortrait def={u.id} size={52} animate={false} />
                <span>{u.name}</span>
              </button>
            ))}
          </div>
          <div className="fl-evolved">
            {evolved.map((u) => (
              <button key={u.id} className="fl-mini" title={u.name} onClick={() => onPickUnit(u.id)}>
                <UnitPortrait def={u.id} size={34} animate={false} />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
