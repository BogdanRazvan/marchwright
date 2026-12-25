import type { PassiveDef, StatMods, Trigger } from '../core';

/** What sets a passive off, in families: each has its own colour and mark on the passive tag. */
export type PassiveKind =
  | 'always'
  | 'start'
  | 'time'
  | 'strike'
  | 'guard'
  | 'wounded'
  | 'death'
  | 'cast'
  | 'nearby'
  | 'moon'
  | 'fire';

interface Moment {
  readonly kind: PassiveKind;
  readonly label: string;
}

const TRIGGER_MOMENT: Readonly<Record<Trigger, Moment>> = {
  onBattleStart: { kind: 'start', label: 'battle start' },
  onInterval: { kind: 'time', label: 'over time' },
  onAttack: { kind: 'strike', label: 'on attack' },
  onAttackHit: { kind: 'strike', label: 'on hit' },
  onAbilityHit: { kind: 'cast', label: 'on skill hit' },
  onCast: { kind: 'cast', label: 'on cast' },
  onTeamCast: { kind: 'cast', label: 'on team cast' },
  onDamaged: { kind: 'guard', label: 'when hurt' },
  onDodge: { kind: 'guard', label: 'on dodge' },
  onStealth: { kind: 'guard', label: 'on vanishing' },
  onBlock: { kind: 'guard', label: 'on block' },
  onReflect: { kind: 'guard', label: 'on reflect' },
  onGiftReflect: { kind: 'guard', label: 'on reflect' },
  onAllyHit: { kind: 'strike', label: 'on ally hit' },
  onAllyAttacked: { kind: 'guard', label: 'ally attacked' },
  onMiss: { kind: 'strike', label: 'on miss' },
  onLowHealth: { kind: 'wounded', label: 'low health' },
  onKill: { kind: 'death', label: 'on kill' },
  onDeath: { kind: 'death', label: 'on death' },
  onEnemyDeath: { kind: 'death', label: 'enemy dies' },
  onAllyDeath: { kind: 'death', label: 'ally dies' },
  onEnemyMiss: { kind: 'guard', label: 'enemy misses' },
  onSummonStole: { kind: 'strike', label: 'summon steals' },
  onSummoned: { kind: 'start', label: 'on summon' },
  onSummonDeath: { kind: 'death', label: 'summon dies' },
  onEnemyAdjacent: { kind: 'nearby', label: 'enemy near' },
  onTransform: { kind: 'moon', label: 'on turning' },
  onCannonFire: { kind: 'fire', label: 'cannon fires' },
  onHexBurst: { kind: 'cast', label: 'hex bursts' },
  onStandEnd: { kind: 'wounded', label: 'last stand ends' },
  onEggHatch: { kind: 'fire', label: 'egg hatches' },
};

/** The moment a passive made only of a special stat shows itself in the fight. */
const STAT_MOMENT: readonly (readonly [keyof NonNullable<StatMods['flat']>, Moment])[] = [
  ['blockFirstAttacks', TRIGGER_MOMENT.onBlock],
  ['dodgeChance', TRIGGER_MOMENT.onDodge],
  ['hexGuardPct', TRIGGER_MOMENT.onDamaged],
  ['decayPct', TRIGGER_MOMENT.onInterval],
  ['lifeSteal', TRIGGER_MOMENT.onAttackHit],
  ['critChance', TRIGGER_MOMENT.onAttackHit],
  ['damagePerCell', TRIGGER_MOMENT.onAttackHit],
  ['reachBonus', TRIGGER_MOMENT.onAttackHit],
  ['rampAttackSpeed', TRIGGER_MOMENT.onAttackHit],
  ['perHexStackPct', TRIGGER_MOMENT.onAttackHit],
  ['vsEngagedPct', TRIGGER_MOMENT.onAttackHit],
  ['damageWhenHurt', { kind: 'wounded', label: 'as health falls' }],
];

/** The moments a passive acts on, in the order its data lists them; `always` when nothing sets it off. */
export function passiveMoments(p: PassiveDef): readonly Moment[] {
  const out: Moment[] = p.oath ? [{ kind: 'guard', label: 'guards allies' }] : [];
  for (const t of p.triggers ?? []) {
    const m = TRIGGER_MOMENT[t.trigger];
    if (!out.includes(m)) out.push(m);
  }
  // Passives built from their own rule or a special stat instead of a trigger.
  if (out.length === 0) {
    if (p.eject || p.reassemble) out.push(TRIGGER_MOMENT.onDeath);
    else if (p.catches !== undefined) out.push(TRIGGER_MOMENT.onAllyDeath);
    else if (p.graveRobber) out.push({ kind: 'death', label: 'near deaths' });
    else if (p.onShieldBreak) out.push({ kind: 'guard', label: 'shield breaks' });
    else if (p.hoard) out.push(TRIGGER_MOMENT.onEggHatch);
    else if (p.wolf) out.push(TRIGGER_MOMENT.onTransform);
    else if (p.stolenStrength) out.push(TRIGGER_MOMENT.onCast);
    else if (p.overflowShieldSec !== undefined) out.push({ kind: 'cast', label: 'on healing' });
    else if (p.dreamer?.vsSleepersPct !== undefined) out.push(TRIGGER_MOMENT.onAttackHit);
    else if (p.piece?.promotePct !== undefined) out.push({ kind: 'nearby', label: 'enemy back row' });
    else {
      for (const [stat, m] of STAT_MOMENT) {
        if (p.stats?.flat?.[stat] !== undefined && !out.includes(m)) out.push(m);
      }
    }
  }
  return out.length > 0 ? out : [{ kind: 'always', label: 'always on' }];
}
