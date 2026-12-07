/// <reference lib="webworker" />
/**
 * Bakes forged figures off the main thread: meshing a figure's clay takes most of a second the first
 * time, and on the main thread that froze the ink wipe into the fight that first showed the unit.
 */
import { bake } from '../forge/bake';
import { modelFigure, type ModelInput } from '../forge/model';

self.onmessage = (e: MessageEvent<{ id: string; input: ModelInput }>) => {
  const { id, input } = e.data;
  const baked = bake(modelFigure(input));
  const buffers = [
    baked.positions,
    baked.normals,
    baked.colors,
    baked.skinIndex,
    baked.skinWeight,
    baked.indices,
  ].map((a) => a.buffer as ArrayBuffer);
  (self as unknown as Worker).postMessage({ id, baked }, buffers);
};
