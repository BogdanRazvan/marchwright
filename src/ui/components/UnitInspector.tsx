import { useEffect, useState } from 'react';
import { SHIELD_HINT, SkillText } from './SkillText';
import {
  describe,
  startingStats,
  statsAt,
  type BattleInput,
  type BattleResult,
  type Stats,
} from '../../core';
import type { UnitInspect } from '../../render3d/types';
import { statLines } from '../format';
import { gameCtx as ctx } from '../store';
import { usedSkills } from './BossBar';
import { PassiveTag } from './PassiveTag';
import { HiddenSkills, ItemIcon, RarityTag, SpellTag, StarTag, TraitBadge, UnitPortrait } from './info';

/** Crowd control and damage over time, by status id: what the panel calls them and their colour. */
const CONTROL: Readonly<Record<string, { name: string; color: string }>> = {
  stun: { name: 'Stunned', color: '#f1c94b' },
  root: { name: 'Rooted', color: '#7fae4a' },
  taunt: { name: 'Taunted', color: '#d65a4a' },
  tied: { name: 'Tied', color: '#7f9a4e' },
  soul_chain: { name: 'Chained', color: '#9a78dc' },
  fire: { name: 'Burning', color: '#f0803a' },
  poison: { name: 'Poisoned', color: '#8fd14f' },
  bleed: { name: 'Bleeding', color: '#c2312b' },
  frost: { name: 'Frost', color: '#9fd6f5' },
  hex: { name: 'Hexed', color: '#a45ee0' },
  stealth: { name: 'Hidden', color: '#9a8fb0' },
  block: { name: 'Blocking', color: '#cfe4f5' },
};

/** A buff's id as words: "squire_ward" reads "Squire ward". */
const statusName = (id: string): string =>
  CONTROL[id]?.name ?? (id.charAt(0).toUpperCase() + id.slice(1)).replace(/_/g, ' ');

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
              <RarityTag level={d.rarity} />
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

        {now.statuses.length > 0 && (
          <div className="ui-statuses">
            {now.statuses.map((s) => (
              <span
                key={s}
                className={`ui-status ${CONTROL[s] ? 'control' : 'buff'}`}
                style={CONTROL[s] ? { borderColor: CONTROL[s].color, color: CONTROL[s].color } : undefined}
              >
                {statusName(s)}
                {(now.stacks[s] ?? 0) > 1 ? ` ×${now.stacks[s]}` : ''}
              </span>
            ))}
          </div>
        )}

        {stats && (
          <StatGrid stats={stats} start={start} tempo={tempo} spread={ctx.config.battle.damageSpread} />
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

/** The unit's stats now; a line a buff or debuff has changed shows it, and what it was. */
function StatGrid({
  stats,
  start,
  tempo,
  spread,
}: {
  stats: Stats;
  start: Stats | null;
  tempo: number;
  spread: number;
}) {
  const before = new Map((start ? statLines(start, tempo, spread) : []).map((l) => [l.label, l.value]));
  // Mana is shown live in its bar above.
  const lines = statLines(stats, tempo, spread).filter((l) => l.label !== 'Mana');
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
