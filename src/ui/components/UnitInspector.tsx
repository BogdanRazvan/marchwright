import { useEffect, useState } from 'react';
import { SHIELD_HINT, SkillText } from './SkillText';
import {
  describe,
  effectsAt,
  startingStats,
  statsAt,
  type BattleInput,
  type BattleResult,
  type Stats,
} from '../../core';
import type { UnitInspect } from '../../render3d/types';
import { effectView } from '../effectInfo';
import { neverAttacks, statLines } from '../format';
import { gameCtx as ctx } from '../store';
import { usedSkills } from './bossFight';
import { PassiveTag } from './PassiveTag';
import { HiddenSkills, ItemIcon, RarityTag, SpellTag, StarTag, TraitBadge, UnitPortrait } from './info';

/** Lines where a lower number is the better one. */
const LOWER_IS_BETTER = new Set(['Damage from others']);

/**
 * A unit picked on the battlefield: its health, shield and mana as they are now, its stats with
 * the buffs and debuffs on it (changes from how it entered the fight are marked), what is on it,
 * its items, ability and passive. It follows the battle as it plays and stays when the unit falls.
 */
export function UnitInspector({
  uid,
  read,
  result,
  input,
  onClose,
}: {
  uid: number;
  /** The unit as the battle view shows it now. */
  read: (uid: number) => UnitInspect | null;
  result: BattleResult;
  input: BattleInput;
  onClose: () => void;
}) {
  // Re-read the unit a few times a second while the battle plays.
  const [, setFrame] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setFrame((f) => f + 1), 150);
    return () => window.clearInterval(timer);
  }, []);
  const now = read(uid);
  if (!now) return null;
  const d = ctx.content.db.units[now.def];
  if (!d) return null;
  // Turned (spec 0121): it casts its wolf skill now.
  const wolfSkill = d.passive?.wolf?.ability;
  const ab =
    ctx.content.db.abilities[wolfSkill && now.statuses.some((s) => s === 'wolf') ? wolfSkill : d.ability];
  const stats = statsAt(result.statLog, uid, now.tick);
  const start = startingStats(result.statLog, uid);
  const items = itemsOf(result, input, uid);
  const at = result.stats.find((s) => s.uid === uid);
  const god = at?.setup === undefined ? undefined : input[at.team][at.setup]?.god;
  const tempo = ctx.config.battle.attackTempo;
  const pct = (x: number, of: number): string =>
    `${of > 0 ? Math.max(0, Math.min(100, (100 * x) / of)) : 0}%`;
  const hpTotal = Math.max(now.maxHp, now.hp + now.shield);

  return (
    <aside className={`unit-inspector ${now.team}`} aria-label={`${d.name}: stats`}>
      <button className="ui-close" onClick={onClose} aria-label="Close" title="Close (Esc)">
        ×
      </button>
      <div className="tt tt-unit">
        <div className="tt-unit-head">
          <UnitPortrait def={now.def} size={56} animate={false} />
          <div className="tt-unit-id">
            <div className="tt-head">
              <span className="tt-title">{d.name}</span>
              <StarTag stars={d.stars} />
            </div>
            <div className="tt-row">
              <TraitBadge id={d.faction} /> {d.class && <TraitBadge id={d.class} />}{' '}
              {god && <TraitBadge id={god} />} <RarityTag level={d.rarity} />
              <span className={`ui-side ${now.team}`}>{now.team === 'player' ? 'Yours' : 'Enemy'}</span>
            </div>
          </div>
        </div>

        {now.alive ? (
          <div className="ui-bars">
            <div className="ui-bar hp" title={`Health and shield. ${SHIELD_HINT}`}>
              <i style={{ width: pct(now.hp, hpTotal) }} />
              <b style={{ left: pct(now.hp, hpTotal), width: pct(now.shield, hpTotal) }} />
              <span>
                {Math.round(now.hp)} / {Math.round(now.maxHp)}
                {now.shield > 0 && <em> +{Math.round(now.shield)}</em>}
              </span>
            </div>
            {now.maxMana > 0 && (
              <div className="ui-bar mana" title="Mana">
                <i style={{ width: pct(now.mana, now.maxMana) }} />
                <span>
                  {Math.round(now.mana)} / {Math.round(now.maxMana)}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="ui-fallen">Fallen</div>
        )}

        {now.alive && <Effects uid={uid} now={now} result={result} rarity={d.rarity} />}

        {stats && (
          <StatGrid
            stats={stats}
            start={start}
            tempo={tempo}
            spread={ctx.config.battle.damageSpread}
            noAttack={neverAttacks(d)}
          />
        )}

        {items.length > 0 && (
          <div className="tt-row">
            {items.map((i, k) => (
              <span key={k} className="tt-item">
                <ItemIcon id={i} size={22} /> {ctx.content.db.items[i]?.name}
              </span>
            ))}
          </div>
        )}

        {d.passive && (
          <div className="tt-ability tt-passive">
            <b className="tt-ability-name">
              {d.passive.name} <PassiveTag passive={d.passive} />
            </b>
            <SkillText
              line={describe(d.passive.description, d.passive, 'triggers', {
                level: d.stars,
                ailments: ctx.config.ailments,
              })}
            />
          </div>
        )}
        {d.bossSkills && <HiddenSkills def={d} used={usedSkills(result, uid, d, now.tick)} />}
        {ab && (d.stats.maxMana > 0 || ab.everyAttacks !== undefined) && (
          <div className="tt-ability">
            <b className="tt-ability-name">
              {ab.name} <SpellTag ability={ab} faction={d.faction} />
            </b>
            <SkillText
              line={describe(ab.description, ab, 'ability', {
                level: d.stars,
                ailments: ctx.config.ailments,
              })}
            />
          </div>
        )}
      </div>
    </aside>
  );
}

/** The unit that spawned as `uid`: its name and side, for "from whom". */
function spawnOf(result: BattleResult, uid: number): { name: string; team: string } | null {
  const e = result.events.find((x) => x.type === 'unitSpawned' && x.uid === uid);
  if (e?.type !== 'unitSpawned') return null;
  return { name: ctx.content.db.units[e.def]?.name ?? '', team: e.team };
}

/** Everything on the unit now: what each effect does, who put it there and how long it still lasts. */
function Effects({
  uid,
  now,
  result,
  rarity,
}: {
  uid: number;
  now: UnitInspect;
  result: BattleResult;
  rarity: number;
}) {
  const tps = ctx.config.battle.ticksPerSecond;
  const mine = spawnOf(result, uid)?.team;
  let hexMult = 1;
  for (const e of result.events)
    if (e.type === 'traitsActive' && e.team !== mine)
      for (const t of e.traits)
        hexMult = ctx.content.db.traits[t.trait]?.thresholds[t.level]?.hex?.perStackMult ?? hexMult;
  const shown = effectsAt(result.events, uid, now.tick).map((e) => ({
    e,
    view: effectView(e, ctx.config, hexMult),
  }));
  const groups = [
    { title: 'Helping', good: true },
    { title: 'Hurting', good: false },
  ].map((g) => ({ ...g, list: shown.filter((x) => x.view.good === g.good) }));
  const shield = now.shield > 0;
  return (
    <section className="ui-effects" aria-label="Effects on it now">
      {shown.length === 0 && !shield && <p className="ui-effects-none">No effects on it now.</p>}
      {groups.map(
        (g) =>
          (g.list.length > 0 || (g.good && shield)) && (
            <div key={g.title} className={`ui-effect-group ${g.good ? 'good' : 'bad'}`}>
              <h4>{g.title}</h4>
              <ul>
                {g.good && shield && (
                  <li>
                    <div className="ui-effect-head">
                      <b>Shield</b>
                    </div>
                    <div>Absorbs the next {Math.round(now.shield)} damage</div>
                  </li>
                )}
                {g.list.map(({ e, view }) => {
                  const by = e.source === uid ? null : spawnOf(result, e.source);
                  return (
                    <li key={e.id}>
                      <div className="ui-effect-head">
                        <b>
                          {view.name}
                          {(e.count > 1 || e.cap !== undefined) &&
                            ` ×${e.count}${e.cap !== undefined ? ` of ${e.cap}` : ''}`}
                        </b>
                        {e.until !== null && (
                          <span className="ui-effect-time">
                            {Math.max(0, (e.until - now.tick) / tps).toFixed(1)}s
                          </span>
                        )}
                      </div>
                      <div>{view.lines.join(', ').replace(/\., /g, '. ')}</div>
                      {by?.name && (
                        <div className="ui-effect-from">
                          From {by.team === now.team ? 'ally' : 'enemy'} {by.name}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ),
      )}
      {rarity >= 2 && (
        <div className="ui-effect-from">
          The ring at its feet shows it is <RarityTag level={rarity} />, not an effect.
        </div>
      )}
    </section>
  );
}

/** The unit's stats now; a line a buff or debuff has changed shows it, and what it was. */
function StatGrid({
  stats,
  start,
  tempo,
  spread,
  noAttack,
}: {
  stats: Stats;
  start: Stats | null;
  tempo: number;
  spread: number;
  noAttack: boolean;
}) {
  const before = new Map(
    (start ? statLines(start, tempo, spread, noAttack) : []).map((l) => [l.label, l.value]),
  );
  // Mana is shown live in its bar above.
  const lines = statLines(stats, tempo, spread, noAttack).filter((l) => l.label !== 'Mana');
  return (
    <div className="stat-grid">
      {lines.map((l) => {
        const was = before.get(l.label);
        const changed = was !== undefined && was !== l.value;
        const up = changed && parseFloat(l.value) > parseFloat(was);
        const good = changed && up !== LOWER_IS_BETTER.has(l.label);
        return (
          <div key={l.label} className={changed ? (good ? 'buffed' : 'debuffed') : undefined}>
            <span className="dim">{l.label}</span>
            <span title={changed ? `Was ${was}` : undefined}>{l.value}</span>
          </div>
        );
      })}
    </div>
  );
}

/** The items the unit brought in: those of the setup on its spawn cell (summons bring none). */
function itemsOf(result: BattleResult, input: BattleInput, uid: number): readonly string[] {
  const spawn = result.events.find((e) => e.type === 'unitSpawned' && e.uid === uid);
  if (!spawn || spawn.type !== 'unitSpawned' || spawn.tick > 0) return [];
  const setup = input[spawn.team].find((s) => s.cell.x === spawn.cell.x && s.cell.y === spawn.cell.y);
  return setup?.items ?? [];
}
