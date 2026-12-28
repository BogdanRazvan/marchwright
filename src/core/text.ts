import type { AilmentRule } from './config/types';
import type { AilmentElement, Amount, AmountSource, Effect } from './effects/types';
import type { Scalar } from './ids';
import { atLevel } from './scalar';

/**
 * Tooltip templates. Numbers in descriptions are never hand-typed; they are tokens resolved
 * against the definition itself, so tuning data updates the text.
 *
 *   {path}     dot path into the definition, e.g. {steps.0.effects.1.durationSec}
 *   {path%}    same, shown as a percentage (0.25 -> 25%)
 *   {-path}    a number without its minus, for words that already say "less" (-20 -> 20)
 *   {ailment.frost.cap}  an element's rule from config (spec 0055): cap, durationSec,
 *              perStack.attackSpeed, perStack.moveSpeed (shown without the minus), movingMult, chilledAt
 *   {0.0.loneAmount}   the same against a target with no ally next to it (loneBonusPct added)
 *   {0.0.lowHpAmount}  a damage effect's full amount against a target under half health (lowHpBonusPct added, a share to the whole percent)
 *   {0.0.perSec}  an ailment effect's damage, the one way every text says it: "40 frost/s", or "40% burn/s" when it
 *              is a share (all the stacks it adds together: 2 stacks of 20 -> 40); poison: "2 poison stacks"
 *
 * Shorthands (leading numbers): on an ability `{s}` = steps.s and `{s.e}` = steps.s.effects.e;
 * on an item or trait threshold `{t}` = triggers.t, `{t.s}` = triggers.t.steps.s and
 * `{t.s.e}` = triggers.t.steps.s.effects.e. A path ending on an Effect shows its main number;
 * on an Amount, the formatted amount; on a per-level value, the value at the unit's level.
 */

export interface TextOpts {
  /** Unit level (stars) for per-level values. */
  readonly level: number;
  /** Element rules from config, for `{ailment.*}` tokens (spec 0055). */
  readonly ailments: Readonly<Record<AilmentElement, AilmentRule>>;
}

const SOURCE_LABEL: Record<AmountSource, string> = {
  selfAttackDamage: 'attack damage',
  selfMaxHp: 'max HP',
  selfMaxMana: 'max mana',
  targetMaxHp: "the target's max HP",
  absorbed: 'damage taken for allies',
  stored: 'the stored damage',
  eventDamage: 'damage dealt',
  previousStepDamage: 'damage dealt',
};

/** The player's word for each ailment. */
export const AILMENT_WORD: Readonly<Record<AilmentElement, string>> = {
  fire: 'burn',
  frost: 'frost',
  poison: 'poison',
  bleed: 'bleed',
  hex: 'hex',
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
  const parts: string[] = [];
  if (a.flat !== undefined) parts.push(round1(atLevel(a.flat, o.level)));
  if (a.pct) {
    const pct = `${round1(atLevel(a.pct.value, o.level))}% of ${SOURCE_LABEL[a.pct.of]}`;
    parts.push(parts.length ? `(+${pct})` : pct);
  }
  return parts.join(' ');
}

/**
 * An ailment's damage a second, all the stacks it adds together: "40 frost/s", "40% burn/s". Poison's damage is
 * fixed, so it says its stacks: "2 poison stacks".
 */
function ailmentPerSec(e: Extract<Effect, { type: 'ailment' }>, o: TextOpts): string {
  const stacks = atLevel(e.stacks ?? 1, o.level);
  if (o.ailments[e.element].dps !== undefined)
    return `${round1(stacks)} ${AILMENT_WORD[e.element]} stack${stacks === 1 ? '' : 's'}`;
  const { flat, pct } = e.dps ?? {};
  const parts = [
    ...(flat !== undefined ? [round1(atLevel(flat, o.level) * stacks)] : []),
    ...(pct ? [`${round1(atLevel(pct.value, o.level) * stacks)}%`] : []),
  ];
  return `${parts.join(' + ')} ${AILMENT_WORD[e.element]}/s`;
}

function effectMain(e: Effect, o: TextOpts): string {
  switch (e.type) {
    case 'damage':
    case 'heal':
    case 'shield':
    case 'gainMana':
    case 'recall':
    case 'scatter':
    case 'bounce':
      return formatAmount(e.amount, o);
    case 'twin':
    case 'decoy':
      return round1(atLevel(e.durationSec, o.level));
    case 'ailment':
      return e.dps ? formatAmount(e.dps, o) : round1(atLevel(e.stacks ?? 1, o.level));
    case 'worsen':
      return round1(atLevel(e.perStack, o.level));
    case 'hot':
      return formatAmount(e.hps, o);
    case 'block':
      return round1(atLevel(e.attacks, o.level));
    case 'stun':
    case 'taunt':
    case 'root':
    case 'stealth':
      return round1(atLevel(e.durationSec, o.level));
    case 'zone':
      return round1(atLevel(e.pulses, o.level));
    case 'blaze':
      return round1(atLevel(e.zone.pulses, o.level) * e.zone.everySec);
    case 'inheritMana':
      return round1(atLevel(e.pct, o.level));
    case 'detonate':
      return e.healPct !== undefined ? round1(atLevel(e.healPct, o.level)) : '';
    case 'summon':
    case 'chainLeap':
    case 'rune':
      return round1(atLevel(e.count, o.level));
    case 'knockback':
    case 'pull':
      return round1(atLevel(e.cells, o.level));
    case 'hurl':
      return round1(atLevel(e.stunIfHeld, o.level));
    case 'stepBack':
      return round1(atLevel(e.to, o.level));
    case 'buff':
      return e.buff.durationSec !== undefined ? round1(atLevel(e.buff.durationSec, o.level)) : '';
    case 'revive':
      return `${round1(e.hpPct)}%`;
    case 'tunnel':
      return round1(atLevel(e.cellsPerSec, o.level));
    case 'strike':
    case 'bomb':
    case 'later':
      return round1(atLevel(e.delaySec, o.level));
    case 'charm':
      return round1(atLevel(e.durationSec, o.level));
    case 'offering':
      return round1(atLevel(e.healPct ?? e.shield?.pct ?? 0, o.level));
    case 'untouchable':
    case 'duel':
    case 'soulChain':
    case 'chasm':
    case 'sandWall':
    case 'swallow':
    case 'tie':
      return round1(atLevel(e.durationSec, o.level));
    case 'dash':
    case 'leap':
    case 'swap':
    case 'formUp':
    case 'pounce':
    case 'doomBrew':
    case 'passPile':
    case 'winterPulse':
    case 'takePlace':
    case 'spoils':
    case 'extraAttack':
    case 'deathWard':
    case 'dropTarget':
    case 'stealBuffs':
    case 'reposition':
    case 'exchange':
    case 'transform':
    case 'feedEgg':
    case 'mirror':
    case 'mimic':
    case 'silence':
    case 'rewrite':
    case 'drainMana':
    case 'rouse':
    case 'emptyStore':
    case 'cleanse':
    case 'endBuff':
    case 'refuge':
    case 'shareBuff':
    case 'passStolen':
    case 'mend':
    case 'erupt':
    case 'volleyAlong':
      return '';
    case 'tradeHealth':
      return round1(atLevel(e.maxPct, o.level));
    case 'writeBack':
      return round1(atLevel(e.hpPct, o.level));
    case 'takeShield':
      return round1(atLevel(e.durationSec, o.level));
    case 'hold':
    case 'sweep':
      return round1(atLevel(e.durationSec, o.level));
    case 'restore':
      return round1(e.sec);
    case 'rally':
      return round1(e.radius);
    case 'sleep':
      return round1(atLevel(e.durationSec, o.level));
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

/** Config slows are negative; tooltips say "slows by", so show their size. */
function absScalar(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(absScalar);
  return typeof v === 'number' ? Math.abs(v) : v;
}

function scaleAmount(a: Amount, by: number, level: number): Amount {
  return {
    ...(a.flat !== undefined ? { flat: atLevel(a.flat, level) * by } : {}),
    ...(a.pct ? { pct: { ...a.pct, value: Math.round(atLevel(a.pct.value, level) * by) } } : {}),
  };
}

function resolvePath(root: unknown, path: string, o?: TextOpts): unknown {
  let cur: unknown = root;
  for (const seg of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    const rec = cur as Record<string, unknown>;
    if (seg === 'stacks' && isEffect(cur) && cur.type === 'ailment' && cur.stacks === undefined) {
      cur = 1;
      continue;
    }
    if (seg === 'perSec' && o && isEffect(cur) && cur.type === 'ailment') {
      cur = ailmentPerSec(cur, o);
      continue;
    }
    // An ailment effect also answers with its element's rule (spec 0055): {0.1.durationSec}, {0.1.cap}.
    if (!(seg in rec) && o && isEffect(cur) && cur.type === 'ailment') {
      cur = (o.ailments[cur.element] as unknown as Record<string, unknown>)[seg];
      continue;
    }
    // How long a zone lies there, from its first pulse to its last (spec 0166).
    if (seg === 'lastsSec' && isEffect(cur) && cur.type === 'zone') {
      cur = (atLevel(cur.pulses, o?.level ?? 1) - 1) * cur.everySec;
      continue;
    }
    if (
      seg === 'loneAmount' &&
      o &&
      isEffect(cur) &&
      cur.type === 'damage' &&
      cur.loneBonusPct !== undefined
    ) {
      cur = scaleAmount(cur.amount, 1 + atLevel(cur.loneBonusPct, o.level) / 100, o.level);
      continue;
    }
    if (
      seg === 'lowHpAmount' &&
      o &&
      isEffect(cur) &&
      cur.type === 'damage' &&
      cur.lowHpBonusPct !== undefined
    ) {
      cur = scaleAmount(cur.amount, 1 + atLevel(cur.lowHpBonusPct, o.level) / 100, o.level);
      continue;
    }
    cur = rec[seg];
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
    const unsigned = raw.startsWith('-');
    const token = raw.slice(unsigned ? 1 : 0, percent ? -1 : undefined);
    const found = token.startsWith('ailment.')
      ? absScalar(resolvePath(o.ailments, token.slice('ailment.'.length)))
      : resolvePath(root, expandShorthand(token, kind), o);
    const v = unsigned ? absScalar(found) : found;
    if (v === undefined) {
      error ??= `unresolved token {${raw}}`;
      return `{${raw}}`;
    }
    if (isScalar(v)) return percent ? `${round1(atLevel(v, o.level) * 100)}%` : round1(atLevel(v, o.level));
    if (isAmount(v)) return formatAmount(v, o);
    if (isEffect(v)) return effectMain(v, o);
    if (typeof v === 'string' && token.endsWith('.perSec')) return v;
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

/**
 * Keyword marks in skill text (spec 0051): `[kind:words]` shows the words with the kind's icon and colour.
 * The words carry the meaning; the icon and colour only help.
 */
export const MARK_KINDS = [
  'dmg',
  'magic',
  'frost',
  'burn',
  'poison',
  'bleed',
  'hex',
  'heal',
  'shield',
  'stun',
  'buff',
  'weak', // a stat of an enemy brought down (attack damage, attack speed), whatever the element
  'time',
] as const;
export type MarkKind = (typeof MARK_KINDS)[number];
export interface TextPart {
  readonly text: string;
  readonly kind: MarkKind | null;
}

/** Split a rendered line into plain text and marked keywords. Unknown kinds stay as plain words. */
export function parseMarks(line: string): TextPart[] {
  const out: TextPart[] = [];
  let last = 0;
  for (const m of line.matchAll(/\[([a-z]+):([^\]]*)\]/g)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: line.slice(last, at), kind: null });
    const kind = (MARK_KINDS as readonly string[]).includes(m[1] ?? '') ? (m[1] as MarkKind) : null;
    out.push({ text: m[2] ?? '', kind });
    last = at + m[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last), kind: null });
  return out;
}

/** The marks' words only, for plain text places (tests, tools). */
export const plainSkill = (line: string): string =>
  parseMarks(line)
    .map((p) => p.text)
    .join('');

/** Marks whose kind is not one of `MARK_KINDS` (a content check). */
export const unknownMarks = (template: string): string[] =>
  [...template.matchAll(/\[([a-z]+):[^\]]*\]/g)]
    .map((m) => m[1] ?? '')
    .filter((k) => !(MARK_KINDS as readonly string[]).includes(k));
