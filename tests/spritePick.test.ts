import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import {
  frameAtTicks,
  loopFrame,
  oneShotFrame,
  pickPlaying,
  roleOfClip,
  swingFrame,
  ticksBefore,
  totalTicks,
} from '../src/art/sprites/pick';
import type { SpriteDef } from '../src/art/sprites/types';
import { look3d } from '../src/art/look3d';
import { contentDb } from '../src/content';

const marshal = SPRITE_DEFS.marshal as SpriteDef;
const clips = look3d(contentDb.units.marshal!).clips;

describe('sprite frame picking (spec 0026)', () => {
  it('maps every clip role the battle plays to a sprite animation', () => {
    expect(roleOfClip(clips, clips.attack2)).toBe('attack');
    expect(roleOfClip(clips, clips.attack3)).toBe('attack');
    expect(roleOfClip(clips, clips.hitHeavy)).toBe('hit');
    expect(roleOfClip(clips, clips.deathForward)).toBe('death');
    expect(roleOfClip(clips, clips.dodgeRight)).toBe('dodge');
    expect(roleOfClip(clips, clips.dodgeBack)).toBe('dodge');
    expect(roleOfClip(clips, clips.cast)).toBe('cast');
    expect(roleOfClip(clips, clips.victory)).toBe('victory');
    expect(roleOfClip(clips, 'Nope')).toBe('idle');
    expect(roleOfClip(clips, null)).toBe('idle');
  });

  it('walks loops through their holds and wraps with the clip', () => {
    const n = totalTicks(marshal, 'idle');
    // Idle: eight steps of a breath, two ticks each.
    expect(n).toBe(16);
    expect(frameAtTicks(marshal, 'idle', 0)).toBe(0);
    expect(frameAtTicks(marshal, 'idle', 1)).toBe(0);
    expect(frameAtTicks(marshal, 'idle', 2)).toBe(1);
    expect(frameAtTicks(marshal, 'idle', 13)).toBe(6);
    expect(loopFrame(marshal, 'idle', 0, 2)).toBe(0);
    expect(loopFrame(marshal, 'idle', 1.999, 2)).toBe(7);
    expect(loopFrame(marshal, 'idle', 2, 2)).toBe(0);
    expect(loopFrame(marshal, 'idle', 5.0, 2)).toBe(loopFrame(marshal, 'idle', 1.0, 2));
  });

  it('puts the contact frame at the clip contact time for any clip length', () => {
    const contact = marshal.anims.attack.contact ?? 0;
    for (const dur of [0.6, 1.0, 1.4, 2.5]) {
      for (const cf of [0.1, 0.24, 0.55]) {
        const at = cf * dur;
        expect(oneShotFrame(marshal, 'attack', at, dur, cf)).toBe(contact);
        expect(oneShotFrame(marshal, 'attack', at + 0.5 / 16, dur, cf)).toBe(contact);
        expect(oneShotFrame(marshal, 'attack', at - 0.01, dur, cf)).toBe(contact - 1);
      }
    }
    expect(ticksBefore(marshal, 'attack', contact)).toBeGreaterThan(0);
  });

  it('holds the first frame before the start and the last after the end', () => {
    expect(oneShotFrame(marshal, 'attack', 0, 2, 0.55)).toBe(0);
    expect(oneShotFrame(marshal, 'attack', 99, 2, 0.55)).toBe(marshal.anims.attack.frames.length - 1);
    // A one-shot with no contact starts with the clip.
    expect(oneShotFrame(marshal, 'hit', 0, 1, 0.4)).toBe(0);
    expect(oneShotFrame(marshal, 'hit', 1.5 / 16, 1, 0.4)).toBe(1);
    expect(oneShotFrame(marshal, 'death', 4.5 / 16, 2.6, 0.4)).toBe(4);
    expect(oneShotFrame(marshal, 'death', 50, 1, 0.4)).toBe(marshal.anims.death.frames.length - 1);
  });

  it('shows a driven swing its own phases: wind-up, coil, smear, blow', () => {
    const c = marshal.anims.attack.contact!;
    expect(swingFrame(marshal, 'attack', { at: 'ready', k: 0 })).toBe(0);
    expect(swingFrame(marshal, 'attack', { at: 'ready', k: 1 })).toBe(c - 2);
    expect(swingFrame(marshal, 'attack', { at: 'coil', k: 0 })).toBe(c - 2);
    expect(swingFrame(marshal, 'attack', { at: 'strike', k: 0.5 })).toBe(c - 1);
    expect(swingFrame(marshal, 'attack', { at: 'hit', sec: 0 })).toBe(c);
    expect(swingFrame(marshal, 'attack', { at: 'hit', sec: 9 })).toBe(marshal.anims.attack.frames.length - 1);
  });

  it('follows a one-shot over the base loop, then weight, then the newest', () => {
    const base = { name: clips.idle, enabled: true, weight: 1, time: 3 };
    const swing = { name: clips.attack, enabled: true, weight: 0.3, time: 0.2 };
    expect(pickPlaying(clips, [base, swing])).toBe(swing);
    expect(pickPlaying(clips, [base, { ...swing, enabled: false }])).toBe(base);
    expect(pickPlaying(clips, [base, { ...swing, weight: 0 }])).toBe(base);
    const old = { name: clips.attack, enabled: true, weight: 0.7, time: 0.9 };
    expect(pickPlaying(clips, [old, swing])).toBe(old);
    const twin = { ...old, time: 0.1 };
    expect(pickPlaying(clips, [old, twin])).toBe(twin);
    expect(pickPlaying(clips, [])).toBeNull();
  });
});
