/**
 * The suite's scheduler (C444): runs playtests up to `jobs` at a time, keeps
 * every carried-save producer ahead of its consumers, and hands back exactly
 * one result per playtest in the order they were given. It knows nothing about
 * emulators or processes: `exec` runs one playtest, wherever that happens.
 */

import path from "node:path";
import type { LoadedPlaytest, PlaytestResult } from "./playtest.js";
import { savedSegments } from "./segments.js";

export interface PoolOptions {
  /** Most playtests running at once (at least 1). */
  jobs: number;
  /** Runs one valid playtest. A rejection becomes that playtest's failure. */
  exec: (entry: LoadedPlaytest) => Promise<PlaytestResult>;
  /** Segment name → its producer (segmentProducers). A segment missing here fails its consumers. */
  producers: ReadonlyMap<string, LoadedPlaytest>;
  /** Why the segment order could not be worked out, added to blocked consumers' errors. */
  orderError?: string;
  /** Called as each playtest finishes, with every result so far in input order. */
  onResult?: (result: PlaytestResult, soFar: PlaytestResult[]) => void;
}

/** A result for a playtest that never reached its first step. */
export function notRun(entry: LoadedPlaytest, error: string | undefined): PlaytestResult {
  const checks = entry.test?.checks ?? "(invalid playtest file)";
  return { name: entry.name, checks, passed: false, failedStep: -1, error, transcripts: [], screenshots: [], frames: 0, ms: 0 };
}

/** A rough running time: one per step, ten more for each battleTurns. */
export function ownWeight(entry: LoadedPlaytest): number {
  const steps = entry.test?.steps ?? [];
  return steps.length + 10 * steps.filter((s) => "battleTurns" in s).length;
}

/** Each playtest's own weight plus its heaviest chain of consumers. */
export function chainWeights(
  loaded: readonly LoadedPlaytest[],
  producers: ReadonlyMap<string, LoadedPlaytest>,
): Map<LoadedPlaytest, number> {
  const consumers = new Map<LoadedPlaytest, LoadedPlaytest[]>();
  for (const entry of loaded) {
    const producer = entry.test?.fromSegment ? producers.get(entry.test.fromSegment) : undefined;
    if (producer) consumers.set(producer, [...(consumers.get(producer) ?? []), entry]);
  }
  const weights = new Map<LoadedPlaytest, number>();
  const visit = (entry: LoadedPlaytest): number => {
    const known = weights.get(entry);
    if (known !== undefined) return known;
    weights.set(entry, ownWeight(entry)); // ends the recursion on a segment cycle
    const total = ownWeight(entry) + Math.max(0, ...(consumers.get(entry) ?? []).map(visit));
    weights.set(entry, total);
    return total;
  };
  for (const entry of loaded) visit(entry);
  return weights;
}

/** Runs every playtest and returns their results in the order of `loaded`. */
export function runPool(loaded: readonly LoadedPlaytest[], opts: PoolOptions): Promise<PlaytestResult[]> {
  const { producers, exec } = opts;
  const jobs = Math.max(1, Math.floor(opts.jobs));
  const weights = chainWeights(loaded, producers);
  const results = new Map<LoadedPlaytest, PlaytestResult>();
  const waiting = new Set(loaded);
  /** Segments whose producer finished: did it pass? */
  const produced = new Map<string, boolean>();
  let running = 0;

  const inOrder = () => loaded.flatMap((entry) => results.get(entry) ?? []);

  const blockedError = (from: string): string => {
    const producer = producers.get(from);
    const why = producer ? `producer ${producer.name} did not pass` : "no producer playtest";
    return `segment "${from}" missing: ${why}${opts.orderError ? ` (${opts.orderError})` : ""}`;
  };

  /** Ready to start, waiting for a producer still to finish, or never going to run. */
  const stateOf = (entry: LoadedPlaytest): "ready" | "waiting" | "blocked" => {
    const from = entry.test?.fromSegment;
    if (!from) return "ready";
    const producer = producers.get(from);
    if (!producer || !weights.has(producer)) return "blocked";
    const passed = produced.get(from);
    return passed === undefined ? "waiting" : passed ? "ready" : "blocked";
  };

  return new Promise((resolve, reject) => {
    const finish = (entry: LoadedPlaytest, result: PlaytestResult) => {
      result.file = path.relative(process.cwd(), entry.file);
      results.set(entry, result);
      for (const segment of savedSegments(entry)) {
        if (producers.get(segment) === entry) produced.set(segment, result.passed);
      }
      opts.onResult?.(result, inOrder());
    };

    const start = (entry: LoadedPlaytest) => {
      running++;
      Promise.resolve()
        .then(() => exec(entry))
        .catch((err: unknown) => notRun(entry, err instanceof Error ? err.message : String(err)))
        .then((result) => {
          running--;
          finish(entry, result);
          schedule();
        })
        .catch(reject); // onResult threw
    };

    const settle = (entry: LoadedPlaytest, error: string | undefined) => {
      waiting.delete(entry);
      finish(entry, notRun(entry, error));
    };

    const schedule = () => {
      // Settle what can never run first; one failed producer can block a whole chain.
      for (let changed = true; changed; ) {
        changed = false;
        for (const entry of [...waiting]) {
          if (!entry.test) settle(entry, entry.error);
          else if (stateOf(entry) === "blocked") settle(entry, blockedError(entry.test.fromSegment!));
          else continue;
          changed = true;
        }
      }
      while (running < jobs) {
        let next: LoadedPlaytest | undefined;
        for (const entry of waiting) {
          if (stateOf(entry) === "ready" && (!next || weights.get(entry)! > weights.get(next)!)) next = entry;
        }
        if (!next) break;
        waiting.delete(next);
        start(next);
      }
      if (running > 0) return;
      // Nothing runs and nothing can start: whatever still waits sits on a segment cycle.
      for (const entry of [...waiting]) settle(entry, blockedError(entry.test!.fromSegment!));
      resolve(inOrder());
    };

    try {
      schedule();
    } catch (err) {
      reject(err as Error);
    }
  });
}
