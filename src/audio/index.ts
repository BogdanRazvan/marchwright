/**
 * The game's sound (spec 0041): the engine, the code made effects and music, and what each battle
 * event sounds like.
 */
import type { BattleEvent } from '../core';
import { audio } from './engine';
import type { SfxId } from './sfx';

export { audio, type AudioSettings } from './engine';
export { music, type StingId, type TrackId } from './music';
export { SFX_IDS, type SfxId } from './sfx';

/** The effect a battle event makes, and how loud, or null for a quiet one. */
export function battleSfx(e: BattleEvent): { id: SfxId; gain: number } | null {
  switch (e.type) {
    case 'attack':
      return e.ranged ? { id: 'shoot', gain: 0.55 } : { id: 'swing', gain: 0.5 };
    case 'damage':
      // Damage over time and overtime ticks stay quiet: they would drown everything else.
      if (e.cause === 'dot' || e.cause === 'chained' || e.cause === 'overtime') return null;
      if (e.blocked) return { id: 'block', gain: 0.8 };
      if (e.crit) return { id: 'crit', gain: 1 };
      if (e.amount + e.absorbed <= 0) return null;
      return e.damageType === 'magic' ? { id: 'hitMagic', gain: 0.7 } : { id: 'hit', gain: 0.75 };
    case 'dodge':
      return { id: 'dodge', gain: 0.7 };
    case 'miss':
      return { id: 'miss', gain: 0.6 };
    case 'abilityCast':
      return { id: 'cast', gain: 0.8 };
    case 'heal':
      return e.amount > 0 ? { id: 'heal', gain: 0.5 } : null;
    case 'shield':
      return e.amount > 0 ? { id: 'shield', gain: 0.55 } : null;
    case 'statusApplied':
      return e.status === 'stun' ? { id: 'stun', gain: 0.8 } : null;
    case 'unitDied':
      return { id: 'death', gain: 0.85 };
    default:
      return null;
  }
}

/** Play a battle event's effect, panned by where it happens (-1 left .. 1 right). */
export function playBattleEvent(e: BattleEvent, pan: number): void {
  const s = battleSfx(e);
  if (s) audio.play(s.id, { pan, gain: s.gain });
}
