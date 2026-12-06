/**
 * Runs a battle simulation without blocking the frame (spec 0070 A): in a worker when the browser has
 * them, else in a later task. The battle screen's view loads its arena meanwhile.
 */
import { useEffect, useState } from 'react';
import { simulate, type BattleInput, type BattleResult, type GameCtx } from '../core';

let worker: Worker | null | undefined;
let nextId = 1;
const waiting = new Map<number, (r: BattleResult) => void>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker =
      typeof Worker === 'function'
        ? new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' })
        : null;
  } catch {
    worker = null;
  }
  if (worker) {
    worker.onmessage = (e: MessageEvent<{ id: number; result: BattleResult }>) => {
      const done = waiting.get(e.data.id);
      waiting.delete(e.data.id);
      done?.(e.data.result);
    };
    worker.onerror = () => {
      // A broken worker: run everything waiting (and everything later) on the main thread.
      worker = null;
    };
  }
  return worker;
}

/** The battle's result, computed off the render path; resolves to the same result as `simulate`. */
export function simulateAsync(input: BattleInput, ctx: GameCtx): Promise<BattleResult> {
  const w = getWorker();
  if (!w) return new Promise((done) => setTimeout(() => done(simulate(input, ctx)), 0));
  const id = nextId++;
  return new Promise((done) => {
    // A worker that never answers (failed to load): fall back after a while.
    const late = setTimeout(() => {
      if (!waiting.has(id)) return;
      waiting.delete(id);
      done(simulate(input, ctx));
    }, 4000);
    waiting.set(id, (r) => {
      clearTimeout(late);
      done(r);
    });
    w.postMessage({ id, input });
  });
}

/** The result for `input`, or null while it is computed. */
export function useSimulation(input: BattleInput | null, ctx: GameCtx): BattleResult | null {
  const [state, setState] = useState<{ input: BattleInput; result: BattleResult } | null>(null);
  useEffect(() => {
    if (!input) return;
    let alive = true;
    void simulateAsync(input, ctx).then((result) => {
      if (alive) setState({ input, result });
    });
    return () => {
      alive = false;
    };
  }, [input, ctx]);
  return state && state.input === input ? state.result : null;
}
