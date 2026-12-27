/**
 * Turns a spell look (src/art/spellLook.ts) into what the player sees when an ability is cast (spec
 * 0091): a team frame (a thin ring under the caster in its team's colour and the ability's own, an ink
 * tether to its targets, rings under them), the ability's real prop in flight (arrows, a chain and hook,
 * herbs, talismans...), its ink mark written on the board, and a burst of light only where it lands.
 * Display only: the outcome is already in the battle's events.
 */
import { Vector3, type Object3D } from 'three';
import type { Prop, School, SpellLook } from '../art/spellLook';
import type { Fx3D } from './fx3d';
import type { Shot } from './shots';
import type { SpellFx } from './spellFx';
import { TEAM_COLOR } from './types';

export interface CastUnit {
  readonly group: Object3D;
  readonly team: 'player' | 'enemy';
  readonly model: { readonly height: number };
  /** What it shoots, and the kind of weapon it leaves (null: it fights hand to hand). */
  readonly shot: Shot | null;
  readonly look: { readonly projectile: string | null };
}

export interface CastHost {
  readonly fx: Fx3D;
  readonly sfx: SpellFx;
  /** Fx seconds now. */
  readonly now: number;
  /** Battle tick of the cast, and ticks per second. */
  readonly tick: number;
  readonly tps: number;
  chest(u: CastUnit): Vector3;
  /** Where its shots leave it right now: the bow, the staff's tip, the open hand. */
  muzzle(u: CastUnit): Vector3;
  shake(amount: number): void;
  /** The ground's top at world depth `z` (a siege raises the enemy half, spec 0097). */
  groundY(z: number): number;
}

/** Flight time of a spell missile, in ticks (its damage is already resolved; keep it quick). */
const MISSILE_TICKS = 4;

const feet = (u: CastUnit): Vector3 => u.group.position.clone();
/** `v` at height `y` over the ground under it (`y` as on the flat floor, whose top is 0.06). */
const onGround = (h: CastHost, v: Vector3, y: number): Vector3 => v.setY(h.groundY(v.z) + y - 0.06);
const followFeet = (u: CastUnit) => (): Vector3 | null => (u.group.visible ? u.group.position : null);

/** The school's own impact, at a point, starting at `at` fx seconds. */
function impact(h: CastHost, school: School, look: SpellLook, p: Vector3, at: number, big = false): void {
  const { fx, sfx } = h;
  const k = big ? 1.6 : 1;
  // Every impact: a bright pop and a burst of the ability's colour (the only glow of a cast).
  fx.particlesAt(p, look.core, at, { count: 1, spread: 0, speed: 0, rise: 0, life: 0.16, size: 0.5 * k });
  fx.particlesAt(p, look.glow, at, {
    count: Math.round(10 * k),
    spread: 0.06,
    speed: 1.5 * k,
    rise: 0.3,
    life: 0.45,
    size: 0.1,
  });
  const ground = onGround(h, p.clone(), 0.06);
  switch (school) {
    case 'fire':
      fx.particlesAt(p, '#ffb347', at, {
        count: Math.round(12 * k),
        spread: 0.15,
        speed: 0.5,
        rise: 1.4,
        life: 0.7,
        size: 0.16,
      });
      fx.ring(ground, 0.2, 0.7 * k, look.glow, at, 0.45);
      break;
    case 'frost':
      sfx.spikes(ground, 'ice', at, {
        count: big ? 7 : 4,
        radius: 0.35 * k,
        height: 0.45 * k,
        inner: true,
        dur: 0.9,
      });
      fx.particlesAt(p, '#e6f8ff', at, {
        count: 8,
        spread: 0.2,
        speed: 0.4,
        rise: -0.3,
        life: 0.8,
        size: 0.08,
        star: true,
      });
      break;
    case 'poison':
      sfx.smoke(ground, '#7fbf3f', at, { radius: 0.5 * k, puffs: big ? 8 : 4, dur: 1.2 });
      break;
    case 'nature':
      fx.particlesAt(p, '#8fd65a', at, {
        count: 10,
        spread: 0.15,
        speed: 0.9,
        rise: 0.6,
        gravity: 1.2,
        life: 0.8,
        size: 0.09,
      });
      break;
    case 'holy':
      sfx.pillar(ground, look.glow, at, { radius: 0.25 * k, height: 2.2, dur: 0.45 });
      break;
    case 'shadow':
      sfx.smoke(ground, '#3a2a4a', at, { radius: 0.35 * k, puffs: 4, dur: 0.8 });
      break;
    case 'blood':
      fx.particlesAt(p, '#b3221c', at, {
        count: 12,
        spread: 0.08,
        speed: 1.1,
        rise: 0.4,
        gravity: 3,
        life: 0.6,
        size: 0.08,
      });
      break;
    case 'tech':
      fx.particlesAt(p, '#bff4ff', at, {
        count: 10,
        spread: 0.02,
        speed: 2.2,
        rise: 0.2,
        gravity: 4,
        life: 0.35,
        size: 0.05,
      });
      break;
    case 'wind':
      fx.ring(onGround(h, p.clone(), 0.06), 0.2, 1.1 * k, look.glow, at, 0.4);
      break;
    case 'earth':
      sfx.spikes(ground, 'rock', at, { count: 5, radius: 0.4, height: 0.35, inner: true, dur: 0.8 });
      break;
    case 'arcane':
      fx.particlesAt(p, look.core, at, {
        count: 8,
        spread: 0.1,
        speed: 0.8,
        rise: 0.4,
        life: 0.6,
        size: 0.1,
        star: true,
      });
      fx.bubble(p, 0.1, 0.4 * k, look.glow, at, 0.3, 0.5);
      break;
  }
}

/**
 * The shot that carries a prop (null: the ability has no flying thing of its own). An archer's ability shoots
 * the archer's own arrow, a harpooner's the same harpoon.
 */
function shotOf(prop: Prop | null, caster: CastUnit): Shot | null {
  if (prop === null) return null;
  if (prop === 'foxfire') return 'orb';
  const kind = prop === 'arrows' ? 'bolt' : prop;
  return caster.shot && caster.look.projectile === kind ? caster.shot : kind;
}

/** World angle that turns an ink mark's +x from `a` toward `b`. */
const angleTo = (a: Vector3, b: Vector3): number => Math.atan2(-(b.z - a.z), b.x - a.x);

export function playCast(h: CastHost, look: SpellLook, caster: CastUnit, targets: readonly CastUnit[]): void {
  const { fx, sfx, now, tick, tps } = h;
  const enemies = targets.filter((t) => t !== caster);
  const foes = enemies.filter((t) => t.team !== caster.team);
  const friends = enemies.filter((t) => t.team === caster.team);
  const first = foes[0] ?? enemies[0] ?? targets[0];
  const flight = MISSILE_TICKS / tps;
  const team = TEAM_COLOR[caster.team];
  const shot = shotOf(look.prop, caster);
  /** A spell with no prop flies as its caster's own shot, or as an orb of its colour. */
  const spell = shot ?? caster.shot ?? 'orb';
  const hand = (): Vector3 => h.muzzle(caster);
  const color = look.color;
  const arrows = look.prop === 'arrows';
  /** The ability's ink mark on the board, if it has one. */
  const ink = (at: Vector3 | (() => Vector3 | null), when: number, radius: number, angle = 0): void => {
    if (look.mark)
      sfx.ink(at, look.mark, color, when, {
        // A line runs the shot's whole length but stays narrow; every other mark keeps to about a cell
        // or its area, so none spreads into a dark bar across the board.
        radius: look.mark === 'line' ? radius : Math.min(radius, look.area ? 2.4 : 1.2),
        ...(look.mark === 'line' ? { width: 0.5 } : {}),
        angle,
        stamp: look.mark === 'hanko',
        dur: look.mark === 'hanko' ? 2 : 1.6,
      });
  };

  // The frame (spec 0091 A + F): who cast it, for which side, and at whom. A thin ring of the team's
  // colour with the ability's colour inside it, an ink line to one or two targets, a ring under each.
  sfx.halo(followFeet(caster), team, now, { radius: 0.64, dur: 1.1 });
  sfx.halo(followFeet(caster), color, now, { radius: 0.5, dur: 1.1 });
  const roped = look.prop === 'hook' || look.prop === 'harpoon';
  if (!roped && enemies.length > 0 && enemies.length <= 2)
    for (const t of enemies)
      sfx.strand(followFeet(caster), followFeet(t), 'ink', team, now, { dur: 0.8, reach: 0.2 });
  for (const t of enemies) sfx.halo(followFeet(t), team, now + 0.12, { radius: 0.48, dur: 0.9, alpha: 0.8 });

  // A chain and hook, or a harpoon on its rope: it flies, the line pays out behind it and holds what
  // it caught while the pull drags it in.
  if (roped) {
    const kind = look.prop === 'hook' ? 'chain' : 'rope';
    const line = kind === 'chain' ? '#3a3640' : '#a88a5c';
    for (const t of foes) {
      const to = (): Vector3 | null => (t.group.visible ? h.chest(t) : null);
      const from = (): Vector3 | null => (caster.group.visible ? h.chest(caster) : null);
      if (shot) fx.shots.shoot(shot, hand, to, tick, tick + MISSILE_TICKS, color);
      sfx.strand(from, to, kind, line, now, { dur: flight + 1, reach: flight });
      impact(h, look.school, look, h.chest(t), now + flight);
    }
    if (look.area && first) ink(feet(first), now + flight, look.area.radius + 0.4);
    h.shake(0.08);
    return;
  }

  // Five talismans fly to the corners of a star around the target, the ink joins them, the seal lands.
  if (look.prop === 'ofuda' && look.mark === 'hanko') {
    const center = first ? feet(first) : feet(caster);
    const r = (look.area?.radius ?? 1) + 0.3;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const p = center.clone().add(new Vector3(Math.cos(a) * r, 0.15, Math.sin(a) * r));
      fx.shots.shoot('ofuda', hand, () => p, tick + i, tick + i + MISSILE_TICKS + 1, color);
    }
    const land = now + (MISSILE_TICKS + 5) / tps;
    sfx.ink(center, 'hanko', color, land, { radius: r + 0.15, write: 0.55, dur: 2.1, stamp: true });
    for (const t of foes) impact(h, look.school, look, h.chest(t), land + 0.45);
    h.shake(0.12);
    return;
  }

  // Healing someone else: the prop (a herb poultice) is tossed to them and a watercolour bloom opens.
  if (look.heal && friends.length > 0) {
    friends.forEach((t, i) => {
      const d = i * 2;
      const toss = MISSILE_TICKS + 3;
      if (shot)
        fx.shots.shoot(
          shot,
          hand,
          () => (t.group.visible ? h.chest(t) : null),
          tick + d,
          tick + d + toss,
          color,
        );
      const at = now + (d + (shot ? toss : 0)) / tps;
      ink(followFeet(t), at, 0.7);
      fx.particlesAt(onGround(h, feet(t), 0.25), color, at, {
        count: 10,
        spread: 0.3,
        speed: 0.1,
        rise: 1,
        life: 1,
        size: 0.09,
      });
    });
    return;
  }

  switch (look.delivery) {
    case 'missile': {
      for (const t of foes.length ? foes : enemies) {
        const to = (): Vector3 | null => (t.group.visible ? h.chest(t) : null);
        if (!shot && (look.mark === 'wave' || look.mark === 'line')) {
          // A wail or a thrust: the ink runs from the caster to the target, no flying thing.
          const a = feet(caster);
          const b = feet(t);
          const mid = a.clone().add(b).multiplyScalar(0.5);
          ink(mid, now, Math.max(0.6, a.distanceTo(b) / 2), angleTo(a, b));
          impact(h, look.school, look, h.chest(t), now + 0.12);
          continue;
        }
        if (!shot && look.mark === 'slash') {
          // A bite or a blow: cuts on the target, the brush slash under it.
          const at = h.chest(t);
          fx.slash(at, new Vector3(1, 0, 0.4), color, now + 0.05, 0.45);
          fx.slash(at, new Vector3(-0.4, 0, 1), color, now + 0.14, 0.45);
          ink(feet(t), now, 0.6, angleTo(feet(caster), feet(t)));
          impact(h, look.school, look, at, now + 0.1);
          continue;
        }
        fx.shots.shoot(spell, hand, to, tick, tick + MISSILE_TICKS, color);
        ink(feet(t), now + flight, 0.6);
        impact(h, look.school, look, h.chest(t), now + flight);
      }
      return;
    }
    case 'beam': {
      for (const t of enemies) {
        const a = feet(caster);
        const b = feet(t);
        if (look.school === 'tech') {
          sfx.lightning(h.chest(caster), h.chest(t), look.glow, now, { dur: 0.4 });
          sfx.lightning(h.chest(caster), h.chest(t), look.core, now + 0.05, { dur: 0.3, width: 0.02 });
        }
        if (shot)
          fx.shots.shoot(shot, hand, () => (t.group.visible ? h.chest(t) : null), tick, tick + 2, color);
        // The line it flies along, written straight through the target.
        const mid = a.clone().add(b).multiplyScalar(0.5);
        ink(mid, now, Math.max(0.7, a.distanceTo(b) / 2 + 0.2), angleTo(a, b));
        impact(h, look.school, look, h.chest(t), now + 2 / tps);
      }
      h.shake(0.06);
      return;
    }
    case 'smite': {
      for (const t of enemies) {
        if (look.school === 'holy')
          sfx.pillar(feet(t), look.glow, now, { radius: 0.4, height: 5, dur: 0.75 });
        else {
          const at = h.chest(t);
          fx.slash(at, new Vector3(1, 0, -0.3), color, now, 0.5);
          fx.slash(at, new Vector3(0.3, 0, 1), color, now + 0.08, 0.5);
        }
        ink(feet(t), now, 0.75, angleTo(feet(caster), feet(t)));
        impact(h, look.school, look, h.chest(t), now + 0.06, true);
      }
      h.shake(0.15);
      return;
    }
    case 'meteor': {
      const center = first ? feet(first) : feet(caster);
      const r = (look.area?.radius ?? 1) + 0.4;
      // The rain's ink is written as it falls; real arrows (or fire) come down on it.
      ink(center, now + flight, r, -Math.PI / 6);
      const drops = look.area ? (arrows ? 12 : 7) : Math.max(3, enemies.length);
      for (let i = 0; i < drops; i++) {
        const tgt = look.area ? null : (enemies[i % enemies.length] ?? null);
        const land = tgt
          ? feet(tgt)
          : center
              .clone()
              .add(new Vector3((Math.random() - 0.5) * r * 1.4, 0, (Math.random() - 0.5) * r * 1.4));
        onGround(h, land, 0.1);
        const from = land.clone().add(new Vector3(-1.2 - Math.random(), 6, 0.6));
        const delay = Math.round(i * (arrows ? 0.6 : 1.2));
        fx.shots.shoot(spell, from, () => land, tick + delay, tick + delay + MISSILE_TICKS + 2, color);
        const at = now + (delay + MISSILE_TICKS + 2) / tps;
        if (arrows)
          fx.particlesAt(onGround(h, land.clone(), 0.1), '#b59a78', at, {
            count: 4,
            spread: 0.05,
            speed: 0.6,
            rise: 0.3,
            gravity: 2,
            life: 0.4,
            size: 0.07,
          });
        else impact(h, look.school, look, onGround(h, land.clone(), 0.25), at, i % 2 === 0);
      }
      if (arrows) for (const t of enemies) impact(h, look.school, look, h.chest(t), now + flight * 1.5);
      h.shake(0.18);
      return;
    }
    case 'nova':
    case 'ground': {
      const center = look.delivery === 'nova' || !first ? feet(caster) : feet(first);
      const r = (look.area?.radius ?? 1) + 0.45;
      // A thrown thing (a flask) lands first; a nova's props fly out to each foe.
      let at = now;
      if (shot && look.delivery === 'ground') {
        const toss = MISSILE_TICKS + 3;
        fx.shots.shoot(shot, hand, () => onGround(h, center.clone(), 0.2), tick, tick + toss, color);
        at = now + toss / tps;
      } else if (shot) {
        foes.forEach((t, i) =>
          fx.shots.shoot(
            shot,
            hand,
            () => (t.group.visible ? h.chest(t) : null),
            tick + i,
            tick + i + MISSILE_TICKS,
            color,
          ),
        );
      }
      ink(center, at, r);
      switch (look.school) {
        case 'frost':
          sfx.spikes(center, 'ice', at + 0.05, { count: 14, radius: r, height: 0.8, dur: 1.3 });
          sfx.smoke(center, '#dff4ff', at, { radius: r, puffs: 8, dur: 1.2 });
          break;
        case 'earth':
          sfx.spikes(center, 'rock', at, { count: 12, radius: r, height: 0.55, dur: 0.9 });
          h.shake(0.25);
          break;
        case 'poison':
        case 'nature':
          sfx.smoke(center, look.school === 'poison' ? '#7fbf3f' : '#a8d080', at, {
            radius: r,
            puffs: 9,
            dur: 1.5,
          });
          break;
        case 'fire':
          fx.particlesAt(onGround(h, center.clone(), 0.2), '#ffb347', at, {
            count: 30,
            spread: r * 0.6,
            speed: 0.6,
            rise: 1.6,
            life: 0.8,
            size: 0.16,
          });
          break;
        default:
          break;
      }
      for (const t of foes.length ? foes : enemies)
        impact(
          h,
          look.school,
          look,
          h.chest(t),
          (shot && look.delivery === 'nova' ? now + flight : at) + 0.08,
        );
      h.shake(0.12);
      return;
    }
    case 'dash': {
      // Gone in a puff where it stood; it strikes on arrival (the move and the hit are their own events).
      sfx.smoke(feet(caster), look.school === 'shadow' ? '#2e2440' : '#6a5a48', now, {
        radius: 0.35,
        puffs: 6,
        dur: 0.7,
      });
      for (const t of enemies) {
        const at = h.chest(t);
        const d = new Vector3(0, 0, 1);
        fx.slash(at, d, color, now + 0.12, 0.45);
        fx.slash(at, d.set(1, 0, 0), color, now + 0.2, 0.45);
        ink(followFeet(t), now + 0.14, 0.7);
        impact(h, look.school, look, at, now + 0.14);
      }
      return;
    }
    case 'mark': {
      for (const t of enemies) {
        sfx.mark(
          () => (t.group.visible ? onGround(h, t.group.position.clone(), t.model.height + 0.1) : null),
          color,
          now,
          { dur: 0.9 },
        );
        impact(h, look.school, look, h.chest(t), now + 0.3, true);
      }
      sfx.smoke(feet(caster), '#2e2440', now, { radius: 0.4, puffs: 7, dur: 0.8 });
      return;
    }
    case 'volley': {
      enemies.forEach((t, i) => {
        const d = Math.round(i * 1.5);
        fx.shots.shoot(
          spell,
          hand,
          () => (t.group.visible ? h.chest(t) : null),
          tick + d,
          tick + d + MISSILE_TICKS,
          color,
        );
        const at = now + (d + MISSILE_TICKS) / tps;
        ink(feet(t), at, 0.55);
        impact(h, look.school, look, h.chest(t), at);
      });
      return;
    }
    case 'flurry': {
      for (const t of enemies) {
        const at = h.chest(t);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI + Math.random() * 0.4;
          fx.slash(
            at,
            new Vector3(Math.cos(a), 0, Math.sin(a)),
            i % 2 ? look.core : color,
            now + i * 0.07,
            0.42,
          );
        }
        ink(feet(t), now, 0.6, angleTo(feet(caster), feet(t)));
        impact(h, look.school, look, at, now + 0.25);
      }
      if (enemies.length === 0) ink(followFeet(caster), now, 0.6);
      return;
    }
    case 'spin': {
      const r = (look.area?.radius ?? 1) + 0.4;
      sfx.blades(followFeet(caster), color, now, { radius: (look.area?.radius ?? 1) * 0.85, dur: 0.75 });
      ink(feet(caster), now, r);
      for (const t of enemies) impact(h, look.school, look, h.chest(t), now + 0.15);
      h.shake(0.08);
      return;
    }
    case 'guard': {
      sfx.dome(() => (caster.group.visible ? h.chest(caster) : null), color, now, {
        radius: 0.62,
        dur: 1.2,
        // A shield, not a light: faint enough that the figure and its ink ring show through.
        alpha: 0.45,
      });
      ink(followFeet(caster), now, look.area ? look.area.radius + 0.5 : 0.85);
      if (look.taunt) fx.ring(feet(caster), 1.8, 0.4, team, now, 0.5, 0.8); // foes drawn in
      if (look.area) for (const t of foes) impact(h, look.school, look, h.chest(t), now + 0.1);
      return;
    }
    case 'buff': {
      // On someone else (a curse, a blessing, a rune): the prop flies to them and the mark is theirs.
      if (enemies.length > 0) {
        for (const t of enemies) {
          const to = (): Vector3 | null => (t.group.visible ? h.chest(t) : null);
          const at = shot ? now + flight : now + 0.1;
          if (shot) fx.shots.shoot(shot, hand, to, tick, tick + MISSILE_TICKS, color);
          ink(followFeet(t), at, 0.65);
          if (t.team !== caster.team || look.knockback) impact(h, look.school, look, h.chest(t), at);
          else
            fx.particlesAt(onGround(h, feet(t), 0.2), color, at, {
              count: 10,
              spread: 0.3,
              speed: 0.1,
              rise: 1.2,
              life: 0.9,
              size: 0.09,
            });
        }
        return;
      }
      ink(followFeet(caster), now, 0.7);
      fx.particlesAt(onGround(h, feet(caster), 0.2), color, now + 0.2, {
        count: 12,
        spread: 0.3,
        speed: 0.1,
        rise: 1.3,
        life: 1,
        size: 0.09,
      });
      return;
    }
    case 'rally': {
      ink(followFeet(caster), now, 0.8);
      targets.forEach((t, i) => {
        const at = now + 0.15 + i * 0.06;
        ink(followFeet(t), at, 0.6);
        fx.particlesAt(onGround(h, feet(t), 0.2), look.core, at, {
          count: 8,
          spread: 0.25,
          speed: 0.1,
          rise: 1.2,
          life: 0.9,
          size: 0.09,
          star: true,
        });
      });
      return;
    }
    case 'siege':
      // The stone in the air and the cells marked on the ground show it (spec 0045).
      return;
    case 'summon': {
      if (look.school === 'tech') {
        const c = h.chest(caster);
        sfx.lightning(c, c.clone().add(new Vector3(0, 3.5, 0)), look.glow, now, { dur: 0.45 });
      }
      if (look.mark) ink(feet(caster), now, 0.95);
      else sfx.smoke(feet(caster), '#2e2440', now, { radius: 0.6, puffs: 8, dur: 1 });
      if (look.mark === 'crack')
        fx.particlesAt(onGround(h, feet(caster), 0.15), '#7a5c3a', now, {
          count: 16,
          spread: 0.3,
          speed: 1,
          rise: 0.8,
          gravity: 3,
          life: 0.7,
          size: 0.1,
        });
      return;
    }
    case 'veil': {
      const dark = look.school === 'shadow';
      sfx.smoke(feet(caster), dark ? '#2e2440' : '#dfe9f0', now, { radius: 0.9, puffs: 14, dur: 1.4 });
      for (const t of foes) impact(h, look.school, look, h.chest(t), now + 0.1);
      return;
    }
  }
}
