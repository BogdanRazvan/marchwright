import { describe, expect, it } from 'vitest';
import { battleSfx, SFX_IDS } from '../src/audio';
import { SYNTH } from '../src/audio/sfx';

/** Spec 0041: every effect has a code made sound, and battle events map to the right ones. */
describe('sound', () => {
  it('every effect id has a code made recipe', () => {
    for (const id of SFX_IDS) expect(typeof SYNTH[id]).toBe('function');
  });

  it('battle events pick their effect', () => {
    const dmg = {
      type: 'damage',
      tick: 1,
      source: 1,
      target: 2,
      amount: 50,
      absorbed: 0,
      damageType: 'physical',
      cause: 'attack',
      hp: 10,
    } as const;
    expect(battleSfx(dmg)?.id).toBe('hit');
    expect(battleSfx({ ...dmg, damageType: 'magic' })?.id).toBe('hitMagic');
    expect(battleSfx({ ...dmg, crit: true })?.id).toBe('crit');
    expect(battleSfx({ ...dmg, blocked: true, amount: 0 })?.id).toBe('block');
    expect(battleSfx({ ...dmg, cause: 'dot' })).toBeNull();
    expect(battleSfx({ type: 'attack', tick: 1, uid: 1, target: 2, ranged: true, hitTick: 4 })?.id).toBe(
      'shoot',
    );
    expect(battleSfx({ type: 'attack', tick: 1, uid: 1, target: 2, ranged: false, hitTick: 4 })?.id).toBe(
      'swing',
    );
    expect(battleSfx({ type: 'unitDied', tick: 1, uid: 1, killer: 2 })?.id).toBe('death');
    expect(
      battleSfx({ type: 'statusApplied', tick: 1, uid: 1, status: 'stun', untilTick: 5, source: 2 })?.id,
    ).toBe('stun');
  });
});
