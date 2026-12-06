/// <reference lib="webworker" />
/**
 * The battle simulation off the main thread (spec 0070 A): the battle screen posts the input, this
 * worker builds its own game context from the same content and posts the result back. The battle is
 * deterministic, so the result is the one the main thread would have computed.
 */
import { simulate, type BattleInput } from '../core';
import { createGameCtx } from '../content';

const ctx = createGameCtx();

self.onmessage = (e: MessageEvent<{ id: number; input: BattleInput }>) => {
  const { id, input } = e.data;
  const result = simulate(input, ctx);
  (self as unknown as Worker).postMessage({ id, result });
};
