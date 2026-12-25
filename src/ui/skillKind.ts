import type { AbilityDef, AilmentElement, DamageType, Effect } from '../core';
import { AILMENT_WORD } from '../core/text';

/** What a skill's tag says before its shape: the damage and elements it really deals, never its battle colour. */
export interface SkillKind {
  readonly label: string;
  /** Names the tag's colour (`.sk-*`): an element it applies, else its damage type, else support. */
  readonly tone: AilmentElement | DamageType | 'support';
}

const DAMAGE_NAME: Readonly<Record<DamageType, string>> = {
  physical: 'physical',
  magic: 'magic',
  true: 'pure',
};

/** For a skill that deals no damage: what it does, most telling first. */
const SUPPORT_NAME: readonly (readonly [Effect['type'], string])[] = [
  ['summon', 'summon'],
  ['swallow', 'swallows a skill'],
  ['heal', 'heal'],
  ['hot', 'heal'],
  ['taunt', 'taunt'],
  ['shield', 'shield'],
  ['block', 'block'],
  ['stun', 'stun'],
  ['root', 'root'],
  ['silence', 'silence'],
  ['charm', 'charm'],
  ['stealBuffs', 'steals buffs'],
  ['mirror', 'mirror'],
  ['stealth', 'vanish'],
  ['extraAttack', 'extra attacks'],
  ['sandWall', 'wall'],
  ['gainMana', 'mana'],
  ['cleanse', 'cleanse'],
  ['buff', 'buff'],
];

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function skillKind(ability: Pick<AbilityDef, 'steps'>): SkillKind {
  const damage = new Set<DamageType>();
  const elements = new Set<AilmentElement>();
  const types = new Set<string>();
  // Effects nest (a rune's burst, a delayed strike), so look through the whole skill.
  const walk = (node: unknown): void => {
    if (node === null || typeof node !== 'object') return;
    if ('type' in node && typeof node.type === 'string') {
      const e = node as Effect;
      types.add(e.type);
      if (e.type === 'damage') damage.add(e.damageType);
      if (e.type === 'ailment') elements.add(e.element);
    }
    Object.values(node).forEach(walk);
  };
  walk(ability.steps);

  const dealt = [...[...damage].map((d) => DAMAGE_NAME[d]), ...[...elements].map((e) => AILMENT_WORD[e])];
  const tone = [...elements][0] ?? [...damage][0];
  if (tone !== undefined) return { label: capital(dealt.join(' + ')), tone };
  const does = new Set(SUPPORT_NAME.filter(([t]) => types.has(t)).map(([, name]) => name));
  return { label: capital([...does].slice(0, 2).join(' + ') || 'support'), tone: 'support' };
}
