import { describe, expect, it } from 'vitest';
import {
  bearingOf,
  dissolveProgress,
  dodgeClip,
  dotSchool,
  hitTier,
  planDeath,
  planHit,
  wrap,
  type Blow,
} from '../src/art/reaction';

const blow = (over: Partial<Blow> = {}): Blow => ({
  amount: 100,
  absorbed: 0,
  maxHp: 1000,
  cause: 'attack',
  weight: 1,
  bearing: 0,
  lethal: false,
  uid: 7,
  tick: 40,
  ...over,
});

describe('hit tiers', () => {
  it('sorts blows by share of health and attacker weight', () => {
    expect(hitTier(blow({ amount: 30 }))).toBe('graze');
    expect(hitTier(blow({ amount: 100 }))).toBe('hit');
    expect(hitTier(blow({ amount: 200 }))).toBe('heavy');
    // A heavy attacker lands a solid blow heavy even below the heavy share.
    expect(hitTier(blow({ amount: 90, weight: 1.3 }))).toBe('heavy');
    // ...but a light attacker's small blow stays a graze.
    expect(hitTier(blow({ amount: 30, weight: 0.8 }))).toBe('graze');
  });

  it('treats damage over time and overtime as grazes, whatever the size', () => {
    expect(hitTier(blow({ amount: 400, cause: 'dot' }))).toBe('graze');
    expect(hitTier(blow({ amount: 400, cause: 'overtime', bearing: null }))).toBe('graze');
  });

  it('shows a blow the shield took entirely as a guard', () => {
    expect(hitTier(blow({ amount: 0, absorbed: 80 }))).toBe('guard');
    expect(planHit(blow({ amount: 0, absorbed: 80 })).clip).toBe('guard');
  });

  it('never raises a guard for a damage tick the shield absorbs', () => {
    expect(hitTier(blow({ amount: 0, absorbed: 24, cause: 'dot', bearing: null }))).toBe('graze');
    expect(planHit(blow({ amount: 0, absorbed: 24, cause: 'dot', bearing: null })).clip).toBeNull();
  });

  it('marks the killing blow, which hits hardest', () => {
    const kill = planHit(blow({ lethal: true }));
    const heavy = planHit(blow({ amount: 300 }));
    expect(kill.tier).toBe('kill');
    expect(kill.knock).toBeGreaterThan(heavy.knock);
    expect(kill.hold).toBeGreaterThan(heavy.hold);
  });

  it('plays a clip for real hits but never for a graze', () => {
    expect(planHit(blow({ amount: 30 })).clip).toBeNull();
    expect(planHit(blow({ amount: 100 })).clip).toBe('hit');
    expect(planHit(blow({ amount: 300 })).clip).toBe('hitHeavy');
  });

  it('scales with weight: heavier tiers knock further, shake more and flash longer', () => {
    const order = [30, 100, 300].map((amount) => planHit(blow({ amount })));
    for (let i = 1; i < order.length; i++) {
      const a = order[i - 1];
      const b = order[i];
      if (!a || !b) throw new Error('missing plan');
      expect(b.knock).toBeGreaterThan(a.knock);
      expect(b.shake).toBeGreaterThanOrEqual(a.shake);
      expect(b.flashSec).toBeGreaterThan(a.flashSec);
    }
  });
});

describe('hit direction', () => {
  it('tips the body away from the source', () => {
    const front = planHit(blow({ bearing: 0 }));
    expect(front.pitch).toBeLessThan(0); // leans back
    expect(Math.abs(front.roll)).toBeLessThan(1e-9);

    const back = planHit(blow({ bearing: Math.PI }));
    expect(back.pitch).toBeGreaterThan(0); // pitched forward

    const left = planHit(blow({ bearing: Math.PI / 2 }));
    expect(left.roll).toBeGreaterThan(0); // tips to its right
    expect(left.twist).toBeLessThan(0); // turns its chest right, away
    expect(Math.abs(left.pitch)).toBeLessThan(1e-9);

    const right = planHit(blow({ bearing: -Math.PI / 2 }));
    expect(right.roll).toBeLessThan(0);
    expect(right.twist).toBeGreaterThan(0);
  });

  it('hunches a damage tick in place instead of pushing the body', () => {
    const p = planHit(blow({ cause: 'dot', amount: 20 }));
    expect(p.tier).toBe('graze');
    expect(p.knock).toBe(0);
    expect(p.pitch).toBeGreaterThan(0);
    expect(p.roll).toBe(0);
  });

  it('flinches straight back when there is no source', () => {
    const p = planHit(blow({ bearing: null, cause: 'overtime', amount: 10 }));
    expect(p.pitch).toBeLessThan(0);
    expect(p.roll).toBe(0);
  });

  it('measures bearings in the unit frame', () => {
    // A unit facing +z (yaw 0): a source at +x stands on its left.
    expect(bearingOf(1, 0, 0)).toBeCloseTo(Math.PI / 2);
    expect(bearingOf(0, 1, 0)).toBeCloseTo(0);
    // Facing +x (yaw π/2): the same source is dead ahead.
    expect(bearingOf(1, 0, Math.PI / 2)).toBeCloseTo(0);
    expect(Math.abs(bearingOf(0, -1, 0))).toBeCloseTo(Math.PI);
  });
});

describe('determinism', () => {
  it('gives the same plan for the same blow, and varies between ticks', () => {
    expect(planHit(blow())).toEqual(planHit(blow()));
    const a = planHit(blow({ tick: 40 }));
    const b = planHit(blow({ tick: 41 }));
    expect(a.tier).toBe(b.tier);
    expect(a.pitch).not.toBe(b.pitch);
  });
});

describe('deaths', () => {
  it('throws a unit struck from the front backwards, facing its killer', () => {
    const d = planDeath(0.4, 'attack');
    expect(d.clip).toBe('death');
    expect(d.turn).toBeCloseTo(0.4);
  });

  it('crumples a unit struck from behind forwards, back to its killer', () => {
    const d = planDeath(Math.PI - 0.2, 'ability');
    expect(d.clip).toBe('deathForward');
    expect(wrap((d.turn ?? 0) - (Math.PI - 0.2 + Math.PI))).toBeCloseTo(0);
    // Sped up so the body lands before it dissolves.
    expect(d.dissolveAt).toBeGreaterThan(2.63 / d.timeScale);
  });

  it('crumples in place with no blow to blame', () => {
    for (const d of [planDeath(null, 'overtime'), planDeath(0, 'dot')]) {
      expect(d.clip).toBe('deathForward');
      expect(d.turn).toBeNull();
    }
  });
});

describe('dissolve', () => {
  it('waits for the body to land, then runs from 0 to 1 and stays gone', () => {
    const d = planDeath(0, 'attack');
    expect(dissolveProgress(0, d)).toBeNull();
    expect(dissolveProgress(d.dissolveAt - 0.01, d)).toBeNull();
    expect(dissolveProgress(d.dissolveAt, d)).toBe(0);
    expect(dissolveProgress(d.dissolveAt + d.dissolveSec / 2, d)).toBeCloseTo(0.5);
    expect(dissolveProgress(d.dissolveAt + d.dissolveSec * 3, d)).toBe(1);
  });

  it('lets a slow forward fall land before it starts', () => {
    const back = planDeath(0, 'attack');
    const forward = planDeath(null, 'dot');
    expect(forward.dissolveAt).toBeGreaterThan(back.dissolveAt);
    expect(dissolveProgress(back.dissolveAt + 0.1, forward)).toBeNull();
  });

  it('has sensible defaults without a plan', () => {
    expect(dissolveProgress(0.5, null)).toBeNull();
    expect(dissolveProgress(10, null)).toBe(1);
  });
});

describe('dodges', () => {
  it('steps away from an attacker at the side', () => {
    expect(dodgeClip(Math.PI / 2, 1, 1)).toBe('dodgeRight');
    expect(dodgeClip(-Math.PI / 2, 1, 1)).toBe('dodge');
  });

  it('picks a deterministic dodge from the front', () => {
    const picks = new Set<string>();
    for (let t = 0; t < 40; t++) {
      expect(dodgeClip(0, 3, t)).toBe(dodgeClip(0, 3, t));
      picks.add(dodgeClip(0, 3, t));
    }
    expect(picks.has('dodgeBack')).toBe(true);
    expect(picks.size).toBeGreaterThan(1);
  });
});

describe('damage over time colours', () => {
  it('follows the strongest element on the unit', () => {
    expect(dotSchool(new Set(['poison', 'fire']))).toBe('fire');
    expect(dotSchool(new Set(['frost']))).toBe('frost');
    expect(dotSchool(new Set(['stun']))).toBeNull();
  });
});
