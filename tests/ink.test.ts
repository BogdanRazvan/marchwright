import { ShaderLib } from 'three';
import { describe, expect, it } from 'vitest';
import { INK, INK_GLSL, inkMisses, patchWorldInk } from '../src/render3d/ink';
import { patchCharacterShader } from '../src/render3d/models';

/** Ink rendering (spec 0017): the edits land on the installed three's real shader sources. */
describe('ink shading', () => {
  it('inks figures: bands and hatching after the light, glowing pieces left out', () => {
    const shader = {
      vertexShader: ShaderLib.standard.vertexShader,
      fragmentShader: ShaderLib.standard.fragmentShader,
    };
    patchCharacterShader(shader);
    expect(shader.fragmentShader).toContain('uniform float mwInkOn;');
    expect(shader.fragmentShader).toMatch(/if \(mwInkOn > 0\.5\)\s+gl_FragColor\.rgb = mwInk\(/);
    // Inked before the rim and the hit glow, so feedback stays bright.
    expect(shader.fragmentShader.indexOf('mwInk(gl_FragColor')).toBeLessThan(
      shader.fragmentShader.indexOf('mwHitAmt > 0.0'),
    );
  });

  it('inks the arena in world space, its mid tones left clean', () => {
    inkMisses.length = 0;
    const shader = {
      vertexShader: ShaderLib.standard.vertexShader,
      fragmentShader: ShaderLib.standard.fragmentShader,
    };
    patchWorldInk(shader);
    expect(inkMisses).toEqual([]);
    expect(shader.vertexShader).toContain('vMwWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    expect(shader.fragmentShader).toMatch(
      /mwInk\(gl_FragColor\.rgb, diffuseColor\.rgb, vMwWorld \* [\d.]+, [\d.]+, [\d.]+ \* mwHatchOn, 0\.0\)/,
    );
    expect(shader.fragmentShader.match(/varying vec3 vMwWorld;/g)).toHaveLength(1);
  });

  it('keeps its bands in order and uses no reserved GLSL words', () => {
    expect(INK.dark).toBeLessThan(INK.mid);
    expect(INK.shadowLevel).toBeLessThan(INK.midLevel);
    expect(INK.midLevel).toBeLessThan(INK.lightLevel);
    // `flat` is an interpolation qualifier in GLSL ES 3.0: it cannot name a variable.
    expect(INK_GLSL).not.toMatch(/\bvec3 flat\b/);
  });
});
