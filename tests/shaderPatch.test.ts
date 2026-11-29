import { describe, expect, it } from 'vitest';
import { ShaderLib } from 'three';
import { patchCharacterShader, patchOutlineShader, shaderMisses } from '../src/render3d/models';

/**
 * The character and outline shaders are three.js programs edited by string replacement. A three
 * upgrade that renames a chunk would make a replacement silently do nothing (no hit glow, no
 * dissolve); this runs the edits on the installed three's real sources.
 */
describe('shader patches', () => {
  it('find every chunk they edit in the standard material program', () => {
    shaderMisses.length = 0;
    const shader = {
      vertexShader: ShaderLib.standard.vertexShader,
      fragmentShader: ShaderLib.standard.fragmentShader,
    };
    patchCharacterShader(shader);
    expect(shaderMisses).toEqual([]);
    for (const name of ['mwHitAmt', 'mwHitDir', 'mwDissolve', 'mwEdgeColor', 'rimStrength', 'vMwCav'])
      expect(shader.fragmentShader).toContain(name);
    expect(shader.vertexShader).toContain('attribute float mwCavity');
    // A mount's mesh units are scaled to its rider's for the noise and the dissolve.
    expect(shader.vertexShader).toContain('vMwObj = position * mwObjScale');
    // The grounding shade's height is per material (a horse's long legs take it only at the hooves).
    expect(shader.fragmentShader).toContain('smoothstep(0.0, mwGround, vMwY)');
    expect(shader.fragmentShader.match(/uniform float mwGround;/g)).toHaveLength(1);
    // Declared once each, so the program compiles.
    expect(shader.fragmentShader.match(/uniform float mwDissolve;/g)).toHaveLength(1);
    expect(shader.fragmentShader.match(/varying vec3 vMwObj;/g)).toHaveLength(1);
  });

  it('find every chunk they edit in the basic material program (outline shells)', () => {
    shaderMisses.length = 0;
    const shader = {
      vertexShader: ShaderLib.basic.vertexShader,
      fragmentShader: ShaderLib.basic.fragmentShader,
    };
    patchOutlineShader(shader);
    expect(shaderMisses).toEqual([]);
    expect(shader.vertexShader).toContain('outlineThickness');
    expect(shader.vertexShader).toContain('vec3 mwO = position * mwObjScale;\nvMwObj = mwO;');
    // The brush width is sampled from the bind pose, not read back from the varying (GLSL ES 3.00).
    expect(shader.vertexShader).toContain('mwNoise(mwO * 3.5)');
    expect(shader.fragmentShader).toContain('mwDissolveField(vMwObj)');
  });

  it('record a chunk that is missing instead of failing silently', () => {
    shaderMisses.length = 0;
    const warn = console.warn;
    console.warn = () => undefined;
    try {
      patchOutlineShader({ vertexShader: 'void main() {}', fragmentShader: 'void main() {}' });
    } finally {
      console.warn = warn;
    }
    expect(shaderMisses).toContain('#include <begin_vertex>');
    expect(shaderMisses).toContain('#include <clipping_planes_fragment>');
  });
});
