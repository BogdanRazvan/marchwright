/**
 * Turns a spell look (src/art/spellLook.ts) into what the player sees when an ability is cast: a rune
 * circle under the caster as the tell, then the spell's own shape (missile, pillar, nova, spikes,
 * smoke...) in its school's colours. Display only: the outcome is already in the battle's events.
 */
import { Vector3, type Object3D } from 'three';
import type { School, SpellLook } from '../art/spellLook';
import type { Projectile } from '../art/look3d';
import type { MachineId } from '../forge/machines/types';
import type { Fx3D } from './fx3d';
import type { SpellFx } from './spellFx';

export interface CastUnit {
  readonly group: Object3D;
  readonly model: { readonly height: number };
  readonly look: { readonly projectile: Projectile | null; readonly machine: MachineId | null };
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
  shake(amount: number): void;
}

/** Flight time of a spell missile, in ticks (its damage is already resolved; keep it quick). */
const MISSILE_TICKS = 4;

const feet = (u: CastUnit): Vector3 => u.group.position.clone();
const followFeet = (u: CastUnit) => (): Vector3 | null => (u.group.visible ? u.group.position : null);

/** The school's own impact, at a point, starting at `at` fx seconds. */
function impact(h: CastHost, school: School, look: SpellLook, p: Vector3, at: number, big = false): void {
  const { fx, sfx } = h;
  const k = big ? 1.6 : 1;
  // Every impact: a bright pop and a burst of the school's glow.
  fx.particlesAt(p, look.core, at, { count: 1, spread: 0, speed: 0, rise: 0, life: 0.16, size: 0.5 * k });
  fx.particlesAt(p, look.glow, at, {
    count: Math.round(10 * k),
    spread: 0.06,
    speed: 1.5 * k,
    rise: 0.3,
    life: 0.45,
    size: 0.1,
  });
  const ground = p.clone().setY(0);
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
      fx.ring(p.clone().setY(0), 0.2, 1.1 * k, look.glow, at, 0.4);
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

export function playCast(h: CastHost, look: SpellLook, caster: CastUnit, targets: readonly CastUnit[]): void {
  const { fx, sfx, now, tick, tps } = h;
  const enemies = targets.filter((t) => t !== caster);
  const first = enemies[0] ?? targets[0];
  const flight = MISSILE_TICKS / tps;

  // The tell: a turning rune circle under the caster and motes rising from the hands.
  sfx.rune(followFeet(caster), look.glow, now, { radius: 0.55, dur: 0.85, spin: 2 });
  fx.particlesAt(h.chest(caster), look.glow, now, {
    count: 10,
    spread: 0.2,
    speed: 0.3,
    rise: 1,
    life: 0.7,
    size: 0.1,
  });

  switch (look.delivery) {
    case 'missile': {
      for (const t of enemies) {
        fx.shoot(
          'orb',
          h.chest(caster),
          () => (t.group.visible ? h.chest(t) : null),
          tick,
          tick + MISSILE_TICKS,
          look.glow,
        );
        impact(h, look.school, look, h.chest(t), now + flight);
      }
      return;
    }
    case 'beam': {
      for (const t of enemies) {
        if (look.school === 'tech') {
          sfx.lightning(h.chest(caster), h.chest(t), look.glow, now, { dur: 0.4 });
          sfx.lightning(h.chest(caster), h.chest(t), look.core, now + 0.05, { dur: 0.3, width: 0.02 });
        }
        fx.beam(h.chest(caster), h.chest(t), look.glow, now, 0.35, look.school === 'tech' ? 0.03 : 0.07);
        fx.beam(h.chest(caster), h.chest(t), look.core, now, 0.2, 0.025);
        impact(h, look.school, look, h.chest(t), now);
      }
      h.shake(0.06);
      return;
    }
    case 'smite': {
      for (const t of enemies) {
        sfx.pillar(feet(t), look.glow, now, { radius: 0.4, height: 5, dur: 0.75 });
        fx.ring(feet(t), 0.2, 1, look.glow, now, 0.5);
        impact(h, look.school, look, h.chest(t), now + 0.06, true);
      }
      h.shake(0.15);
      return;
    }
    case 'meteor': {
      const center = first ? feet(first) : feet(caster);
      const r = (look.area?.radius ?? 1) + 0.4;
      // Mark the ground where it will fall, then the rain lands.
      sfx.rune(center, look.glow, now, { radius: r, dur: 0.6 + flight * 2, spin: 0.6, alpha: 0.6 });
      const drops = look.area ? 7 : Math.max(3, enemies.length);
      for (let i = 0; i < drops; i++) {
        const tgt = look.area ? null : (enemies[i % enemies.length] ?? null);
        const land = tgt
          ? feet(tgt)
          : center
              .clone()
              .add(new Vector3((Math.random() - 0.5) * r * 1.4, 0, (Math.random() - 0.5) * r * 1.4));
        land.y = 0.1;
        const from = land.clone().add(new Vector3(-1.2 - Math.random(), 6, 0.6));
        const delay = Math.round(i * 1.2);
        fx.shoot('orb', from, () => land, tick + delay, tick + delay + MISSILE_TICKS + 2, look.glow);
        impact(
          h,
          look.school,
          look,
          land.clone().setY(0.25),
          now + (delay + MISSILE_TICKS + 2) / tps,
          i % 2 === 0,
        );
      }
      h.shake(0.18);
      return;
    }
    case 'nova':
    case 'ground': {
      const center = look.delivery === 'nova' || !first ? feet(caster) : feet(first);
      const r = (look.area?.radius ?? 1) + 0.45;
      sfx.rune(center, look.glow, now, { radius: r, dur: 0.9, spin: 1, alpha: 0.75 });
      fx.ring(center, 0.3, r + 0.2, look.glow, now, 0.55, 1);
      switch (look.school) {
        case 'frost':
          sfx.spikes(center, 'ice', now + 0.05, { count: 14, radius: r, height: 0.8, dur: 1.3 });
          sfx.smoke(center, '#dff4ff', now, { radius: r, puffs: 8, dur: 1.2 });
          break;
        case 'earth':
          sfx.spikes(center, 'rock', now, { count: 12, radius: r, height: 0.55, dur: 0.9 });
          fx.particlesAt(center.clone().setY(0.15), '#b59a78', now, {
            count: 20,
            spread: r * 0.5,
            speed: 1,
            rise: 0.4,
            gravity: 1,
            life: 0.8,
            size: 0.16,
          });
          h.shake(0.25);
          break;
        case 'poison':
        case 'nature':
          sfx.spikes(center, 'thorn', now + 0.05, { count: 12, radius: r * 0.9, height: 0.6, dur: 1.4 });
          sfx.smoke(center, look.school === 'poison' ? '#7fbf3f' : '#a8d080', now, {
            radius: r,
            puffs: 9,
            dur: 1.5,
          });
          break;
        case 'holy':
          sfx.pillar(center, look.glow, now, { radius: 0.7, height: 3, dur: 0.6 });
          fx.particlesAt(center.clone().setY(0.2), look.core, now, {
            count: 24,
            spread: r * 0.6,
            speed: 0.3,
            rise: 1.2,
            life: 1.1,
            size: 0.1,
            star: true,
          });
          break;
        case 'fire':
          fx.particlesAt(center.clone().setY(0.2), '#ffb347', now, {
            count: 30,
            spread: r * 0.6,
            speed: 0.6,
            rise: 1.6,
            life: 0.8,
            size: 0.16,
          });
          break;
        default:
          fx.bubble(center.clone().setY(0.4), 0.2, r * 0.8, look.glow, now, 0.45, 0.35);
          fx.particlesAt(center.clone().setY(0.2), look.glow, now, {
            count: 24,
            spread: r * 0.6,
            speed: 1.3,
            rise: 1,
            gravity: 2,
            life: 0.8,
            size: 0.13,
          });
      }
      for (const t of enemies) impact(h, look.school, look, h.chest(t), now + 0.08);
      h.shake(0.12);
      return;
    }
    case 'dash': {
      // Gone in a puff where it stood; it strikes on arrival (the move and the hit are their own events).
      sfx.smoke(feet(caster), look.school === 'shadow' ? '#2e2440' : '#5a2020', now, {
        radius: 0.35,
        puffs: 6,
        dur: 0.7,
      });
      for (const t of enemies) {
        const at = h.chest(t);
        const d = new Vector3(0, 0, 1);
        fx.slash(at, d, look.glow, now + 0.12, 0.45);
        fx.slash(at, d.set(1, 0, 0), look.glow, now + 0.2, 0.45);
        impact(h, look.school, look, at, now + 0.14);
      }
      return;
    }
    case 'mark': {
      for (const t of enemies) {
        sfx.mark(
          () => (t.group.visible ? t.group.position.clone().setY(t.model.height + 0.1) : null),
          look.glow,
          now,
          { dur: 0.9 },
        );
        impact(h, look.school, look, h.chest(t), now + 0.3, true);
      }
      sfx.smoke(feet(caster), '#2e2440', now, { radius: 0.4, puffs: 7, dur: 0.8 });
      return;
    }
    case 'volley': {
      const kind = caster.look.projectile ?? 'orb';
      enemies.forEach((t, i) => {
        const d = Math.round(i * 1.5);
        fx.shoot(
          kind,
          h.chest(caster),
          () => (t.group.visible ? h.chest(t) : null),
          tick + d,
          tick + d + MISSILE_TICKS,
          look.glow,
          tick + d,
          caster.look.machine,
        );
        impact(h, look.school, look, h.chest(t), now + (d + MISSILE_TICKS) / tps);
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
            i % 2 ? look.core : look.glow,
            now + i * 0.07,
            0.42,
          );
        }
        impact(h, look.school, look, at, now + 0.25);
      }
      return;
    }
    case 'spin': {
      sfx.blades(followFeet(caster), look.glow, now, { radius: (look.area?.radius ?? 1) * 0.85, dur: 0.75 });
      fx.ring(feet(caster), 0.4, (look.area?.radius ?? 1) + 0.4, look.glow, now, 0.5);
      for (const t of enemies) impact(h, look.school, look, h.chest(t), now + 0.15);
      h.shake(0.08);
      return;
    }
    case 'guard': {
      sfx.dome(() => (caster.group.visible ? h.chest(caster) : null), look.glow, now, {
        radius: 0.62,
        dur: 1.2,
      });
      if (look.taunt) fx.ring(feet(caster), 1.8, 0.4, '#e2604f', now, 0.5, 0.8); // foes drawn in
      if (look.root || look.knockback)
        sfx.spikes(feet(caster), 'thorn', now, { count: 12, radius: 1.2, height: 0.6, dur: 1.3 });
      if (look.area) {
        fx.ring(feet(caster), 0.3, look.area.radius + 0.5, look.glow, now, 0.5);
        for (const t of enemies) impact(h, look.school, look, h.chest(t), now + 0.1);
      }
      return;
    }
    case 'buff': {
      fx.particlesAt(feet(caster).setY(0.2), look.glow, now, {
        count: 16,
        spread: 0.3,
        speed: 0.1,
        rise: 1.4,
        life: 1,
        size: 0.1,
        star: true,
      });
      fx.bubble(h.chest(caster), 0.2, 0.55, look.glow, now, 0.5, 0.35, () =>
        caster.group.visible ? h.chest(caster) : null,
      );
      if (look.heal)
        fx.particlesAt(feet(caster).setY(0.2), '#8fe08a', now, {
          count: 10,
          spread: 0.3,
          speed: 0.1,
          rise: 1,
          life: 1,
          size: 0.1,
        });
      return;
    }
    case 'rally': {
      sfx.pillar(feet(caster), look.glow, now, { radius: 0.35, height: 3, dur: 0.6 });
      for (const t of targets) {
        sfx.rune(followFeet(t), look.glow, now + 0.1, { radius: 0.45, dur: 0.9 });
        fx.particlesAt(feet(t).setY(0.2), look.core, now + 0.1, {
          count: 8,
          spread: 0.25,
          speed: 0.1,
          rise: 1.2,
          life: 0.9,
          size: 0.09,
          star: true,
        });
      }
      return;
    }
    case 'siege':
      // The stone in the air and the cells marked on the ground show it (spec 0045).
      return;
    case 'summon': {
      // Calling in a construct: energy arcs up into the sky (the new unit lands in its own pillar).
      const c = h.chest(caster);
      sfx.lightning(c, c.clone().add(new Vector3(0, 3.5, 0)), look.glow, now, { dur: 0.45 });
      sfx.rune(feet(caster), look.glow, now, { radius: 0.9, dur: 1.1, spin: 3 });
      return;
    }
    case 'veil': {
      const dark = look.school === 'shadow';
      sfx.smoke(feet(caster), dark ? '#2e2440' : '#dfe9f0', now, { radius: 0.9, puffs: 14, dur: 1.4 });
      if (look.heal)
        fx.particlesAt(feet(caster).setY(0.2), '#8fe08a', now, {
          count: 10,
          spread: 0.3,
          speed: 0.1,
          rise: 1,
          life: 1,
          size: 0.1,
        });
      for (const t of enemies) impact(h, look.school, look, h.chest(t), now + 0.1);
      return;
    }
  }
}
