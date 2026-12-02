import type { Amount, AmountSource, Effect } from './effects/types';
import type { Scalar } from './ids';
import { atLevel } from './scalar';

/**
 * Tooltip templates. Numbers in descriptions are never hand-typed; they are tokens resolved
 * against the definition itself, so tuning data updates the text.
 *
 *   {path}     dot path into the definition, e.g. {steps.0.effects.1.durationSec}
 *   {path%}    same, shown as a percentage (0.25 -> 25%)
 *
 * Shorthands (leading numbers): on an ability `{s}` = steps.s and `{s.e}` = steps.s.effects.e;
 * on an item or trait threshold `{t}` = triggers.t, `{t.s}` = triggers.t.steps.s and
 * `{t.s.e}` = triggers.t.steps.s.effects.e. A path ending on an Effect shows its main number;
 * on an Amount, the formatted amount; on a per-level value, the value at the unit's level.
 */

export interface TextOpts {
  /** Unit level (stars) for per-level values. */
  readonly level: number;
  /** Ability power of the unit, for amounts flagged `ap`. */
  readonly abilityPower: number;
}

const SOURCE_LABEL: Record<AmountSource, string> = {
  selfAttackDamage: 'attack damage',
  selfMaxHp: 'max HP',
  selfMaxMana: 'max mana',
  targetMaxHp: "target's max HP",
  absorbed: 'damage taken for allies',
  eventDamage: 'damage dealt',
  previousStepDamage: 'damage dealt',
};

const round1 = (n: number): string => {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};

function isScalar(v: unknown): v is Scalar {
  return typeof v === 'number' || (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'number'));
}

function isAmount(v: unknown): v is Amount {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && ('flat' in v || 'pct' in v);
}

function isEffect(v: unknown): v is Effect {
  return typeof v === 'object' && v !== null && 'type' in v && typeof v.type === 'string';
}

export function formatAmount(a: Amount, o: TextOpts): string {
  const mult = a.ap ? 1 + o.abilityPower / 100 : 1;
  const parts: string[] = [];
  if (a.flat !== undefined) parts.push(round1(atLevel(a.flat, o.level) * mult));
  if (a.pct) {
    const pct = `${round1(atLevel(a.pct.value, o.level) * mult)}% of ${SOURCE_LABEL[a.pct.of]}`;
    parts.push(parts.length ? `(+${pct})` : pct);
  }
  return parts.join(' ');
}

function effectMain(e: Effect, o: TextOpts): string {
  switch (e.type) {
    case 'damage':
    case 'heal':
    case 'shield':
    case 'gainMana':
      return formatAmount(e.amount, o);
    case 'dot':
      return formatAmount(e.dps, o);
    case 'hot':
      return formatAmount(e.hps, o);
    case 'block':
      return round1(atLevel(e.attacks, o.level));
    case 'stun':
    case 'taunt':
    case 'root':
    case 'stealth':
      return round1(atLevel(e.durationSec, o.level));
    case 'summon':
    case 'rune':
      return round1(atLevel(e.count, o.level));
    case 'knockback':
    case 'pull':
      return round1(atLevel(e.cells, o.level));
    case 'stepBack':
      return round1(atLevel(e.to, o.level));
    case 'buff':
      return e.buff.durationSec !== undefined ? round1(atLevel(e.buff.durationSec, o.level)) : '';
    case 'revive':
      return `${round1(e.hpPct)}%`;
    case 'strike':
      return round1(atLevel(e.delaySec, o.level));
    case 'dash':
    case 'leap':
    case 'winterPulse':
    case 'extraAttack':
    case 'deathWard':
    case 'dropTarget':
      return '';
  }
}

function expandShorthand(path: string, kind: 'ability' | 'triggers'): string {
  const segs = path.split('.');
  const leadingDigits = segs.findIndex((s) => !/^\d+$/.test(s));
  const n = leadingDigits === -1 ? segs.length : leadingDigits;
  if (n === 0) return path;
  const rest = segs.slice(n);
  const [a, b, c] = segs;
  if (kind === 'ability') {
    if (n === 1) return ['steps', a, ...rest].join('.');
    if (n === 2) return ['steps', a, 'effects', b, ...rest].join('.');
  } else {
    if (n === 1) return ['triggers', a, ...rest].join('.');
    if (n === 2) return ['triggers', a, 'steps', b, ...rest].join('.');
    if (n === 3) return ['triggers', a, 'steps', b, 'effects', c, ...rest].join('.');
  }
  return path;
}

function resolvePath(root: unknown, path: string): unknown {
  let cur: unknown = root;
  for (const seg of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

export type TemplateResult =
  { readonly ok: true; readonly text: string } | { readonly ok: false; readonly error: string };

export function renderTemplate(
  template: string,
  root: unknown,
  kind: 'ability' | 'triggers',
  o: TextOpts,
): TemplateResult {
  let error: string | null = null;
  const text = template.replace(/\{([^}]+)\}/g, (_m, raw: string) => {
    const percent = raw.endsWith('%');
    const token = percent ? raw.slice(0, -1) : raw;
    const v = resolvePath(root, expandShorthand(token, kind));
    if (v === undefined) {
      error ??= `unresolved token {${raw}}`;
      return `{${raw}}`;
    }
    if (isScalar(v)) return percent ? `${round1(atLevel(v, o.level) * 100)}%` : round1(atLevel(v, o.level));
    if (isAmount(v)) return formatAmount(v, o);
    if (isEffect(v)) return effectMain(v, o);
    error ??= `token {${raw}} does not point at a number, amount or effect`;
    return `{${raw}}`;
  });
  return error ? { ok: false, error } : { ok: true, text };
}

/** Render or fall back to the raw template (UI convenience; the validator guarantees success). */
export function describe(template: string, root: unknown, kind: 'ability' | 'triggers', o: TextOpts): string {
  const r = renderTemplate(template, root, kind, o);
  return r.ok ? r.text : template;
}
