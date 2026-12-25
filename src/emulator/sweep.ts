/**
 * Seed sweeps (C448): run a playtest marked `"sweep": true` once per seed and
 * count what happened, so "how often does a player meet it?" gets a number
 * instead of one lucky or unlucky run. Pure functions: run-playtests.ts runs
 * the entries (`--seeds 1-50`) and writes the files.
 */

import type { LoadedPlaytest, Playtest, PlaytestResult } from "./playtest.js";

/** A playtest to run once in a sweep: one seed of a swept playtest, or a pinned one on its own seed. */
export interface SweepEntry extends LoadedPlaytest {
  /** The playtest's name without the @s suffix. */
  base: string;
  /** The seed index (1, 2, 3 …); absent when pinned. */
  seedIndex?: number;
  /** The u32 its seedRng step writes instead of the file's value. */
  seedOverride?: number;
}

export interface SweepResult extends PlaytestResult {
  base: string;
  seedIndex?: number;
  /** The u32 in gRngValue when the measured part began: the swept seed, or a pinned playtest's own. */
  seed?: number;
  outcome: RunOutcome;
}

export type RunOutcome = "ok" | "check missed" | "run broke";

/** "1-50", "7" or "1-3,9" → the seed indexes, each once, in the order given. */
export function parseSeeds(spec: string | undefined): number[] {
  const bad = (): never => {
    throw new Error(`--seeds needs whole numbers of 1 or more, like 1-50, 7 or 1-3,9; got ${JSON.stringify(spec ?? "")}`);
  };
  const out = new Set<number>();
  for (const part of (spec ?? "").split(",")) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part.trim());
    if (!m) return bad();
    const from = Number(m[1]);
    const to = m[2] === undefined ? from : Number(m[2]);
    if (from < 1 || to < from || to > 0xffffffff || to - from >= 100_000) return bad();
    for (let i = from; i <= to; i++) out.add(i);
  }
  return [...out];
}

/**
 * Seed index → a well-spread u32. The game's generator is linear, so raw seeds
 * 1, 2, 3 … would give evenly spaced first rolls instead of independent ones.
 */
export function mixSeed(index: number): number {
  let z = Math.imul(index, 0x9e3779b9) >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x21f0aaad) >>> 0;
  z = Math.imul(z ^ (z >>> 15), 0x735a2d97) >>> 0;
  return (z ^ (z >>> 15)) >>> 0;
}

/**
 * One entry per seed for each playtest marked `"sweep": true`; the others stay
 * as one pinned entry on their own seed. Throws for playtests that use carried
 * saves: every seed would write or need the same segment.
 */
export function expandSweep(loaded: readonly LoadedPlaytest[], seeds: readonly number[]): SweepEntry[] {
  return loaded.flatMap((entry): SweepEntry[] => {
    const { test } = entry;
    if (test && (test.fromSegment || test.steps.some((s) => "saveSegment" in s))) {
      throw new Error(`${entry.name}: --seeds cannot run a playtest that uses saveSegment or fromSegment`);
    }
    if (!test?.sweep) return [{ ...entry, base: entry.name }];
    return seeds.map((seedIndex) => ({
      ...entry,
      base: entry.name,
      name: `${entry.name}@s${seedIndex}`,
      seedIndex,
      seedOverride: mixSeed(seedIndex),
    }));
  });
}

const seedStep = (test: Playtest | undefined) => test?.steps.findIndex((s) => "seedRng" in s) ?? -1;

/**
 * What one run says. An `expect…` step that fails after the seed is a missed
 * check: data. Anything else is a broken run, including an expectation that
 * fails before the seed was set, because no seed can have caused that.
 */
export function classifyRun(result: PlaytestResult, test: Playtest | undefined): RunOutcome {
  if (result.passed) return "ok";
  const at = result.failedStep ?? -1;
  const step = at >= 0 ? test?.steps[at] : undefined;
  if (!step || at < seedStep(test)) return "run broke";
  return Object.keys(step)[0].startsWith("expect") ? "check missed" : "run broke";
}

/** A pool result under its entry's own name, with its seed and what it says. */
export function sweepResult(entry: SweepEntry, result: PlaytestResult): SweepResult {
  const own = entry.test?.steps[seedStep(entry.test)];
  const seed = entry.seedOverride ?? (own && "seedRng" in own ? own.seedRng : undefined);
  return {
    ...result,
    name: entry.name,
    base: entry.base,
    ...(entry.seedIndex === undefined ? {} : { seedIndex: entry.seedIndex }),
    ...(seed === undefined ? {} : { seed }),
    outcome: classifyRun(result, entry.test),
  };
}

export interface HuntStats {
  target: string;
  maxEncounters: number;
  met: number;
  /** metWithin[i] = runs that met the target by encounter i + 1. */
  metWithin: number[];
  /** Median encounter of the first meeting over all N runs; null = beyond maxEncounters. */
  medianMetAt: number | null;
  /** Encounters in runs that did not break, and how many of them were the target. */
  encounters: number;
  targetEncounters: number;
  stepsPerEncounter: number | null;
  /** Frames from the start of the hunt to the first meeting, over the runs that met. */
  medianFrames: number | null;
  longestFrames: number | null;
  /** The first wild Pokémon each run met. */
  firstMet: Record<string, number>;
  neverMet: number[];
}

export interface Spread {
  mean: number;
  min: number;
  max: number;
}

export interface BattleStats {
  wins: number;
  notWon: number[];
  /** Wins in which some Pokémon still standing ended at 1-10% HP (C449). */
  closeWins: number;
  faints: Spread | null;
  turns: Spread | null;
}

export interface SweepSummary {
  base: string;
  checks: string;
  /** Ran once on its own seed. */
  pinned: boolean;
  seed?: number;
  n: number;
  ok: number;
  /** Seed indexes of runs whose check missed, and of runs that broke (with the first error). */
  missed: number[];
  broken: number[];
  brokenError?: string;
  hunt?: HuntStats;
  battles?: BattleStats;
}

/** Middle value (mean of the two middle ones); Infinity sorts last. */
function median(values: readonly number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const spread = (values: readonly number[]): Spread | null =>
  values.length ? { mean: values.reduce((a, b) => a + b, 0) / values.length, min: Math.min(...values), max: Math.max(...values) } : null;

const indexes = (runs: readonly SweepResult[]) => runs.map((r) => r.seedIndex ?? 0);

function huntStats(runs: readonly SweepResult[], test: Playtest | undefined): HuntStats | undefined {
  const step = test?.steps.filter((s) => "wildHunt" in s).at(-1);
  if (!step || !("wildHunt" in step)) return undefined;
  const { species: target, maxEncounters } = step.wildHunt;
  // A broken run stays in N but counts as not met, whatever it saw before it broke.
  const whole = runs.filter((r) => r.outcome !== "run broke");
  const hunts = whole.flatMap((r) => r.hunts?.at(-1) ?? []);
  const metAt = (r: SweepResult) => (r.outcome === "run broke" ? null : (r.hunts?.at(-1)?.metAt ?? null));
  const all = hunts.flatMap((h) => h.encounters);
  const frames = hunts.filter((h) => h.metAt !== null).map((h) => h.encounters[h.metAt! - 1].frame);
  const steps = hunts.reduce((n, h) => n + h.steps, 0);
  const mid = median(runs.map((r) => metAt(r) ?? Infinity));
  const firstMet: Record<string, number> = {};
  for (const h of hunts) if (h.encounters[0]) firstMet[h.encounters[0].species] = (firstMet[h.encounters[0].species] ?? 0) + 1;
  return {
    target,
    maxEncounters,
    met: runs.filter((r) => metAt(r) !== null).length,
    metWithin: Array.from({ length: maxEncounters }, (_, i) => runs.filter((r) => (metAt(r) ?? Infinity) <= i + 1).length),
    medianMetAt: mid === null || !Number.isFinite(mid) ? null : mid,
    encounters: all.length,
    targetEncounters: all.filter((e) => e.species === target).length,
    stepsPerEncounter: all.length ? steps / all.length : null,
    medianFrames: median(frames),
    longestFrames: frames.length ? Math.max(...frames) : null,
    firstMet,
    neverMet: indexes(runs.filter((r) => metAt(r) === null)),
  };
}

function battleStats(runs: readonly SweepResult[]): BattleStats | undefined {
  const last = (r: SweepResult) => r.battleSummaries?.at(-1);
  if (!runs.some(last)) return undefined;
  const won = (r: SweepResult) => r.outcome !== "run broke" && last(r)?.outcome === "win";
  const close = (r: SweepResult) => last(r)?.playerEndHpPercent?.some((hp) => hp >= 1 && hp <= 10) ?? false;
  const fought = runs.flatMap((r) => (r.outcome === "run broke" ? [] : (last(r) ?? [])));
  return {
    wins: runs.filter(won).length,
    notWon: indexes(runs.filter((r) => !won(r))),
    closeWins: runs.filter((r) => won(r) && close(r)).length,
    faints: spread(fought.map((b) => b.playerFaints)),
    turns: spread(fought.map((b) => b.turns)),
  };
}

/** One summary per playtest, in the order the entries were given. */
export function summarizeSweep(entries: readonly SweepEntry[], results: readonly SweepResult[]): SweepSummary[] {
  return [...new Set(entries.map((e) => e.base))].map((base) => {
    const { test, seedIndex } = entries.find((e) => e.base === base)!;
    const runs = results.filter((r) => r.base === base);
    const broke = runs.filter((r) => r.outcome === "run broke");
    const pinned = seedIndex === undefined;
    return {
      base,
      checks: test?.checks ?? "(invalid playtest file)",
      pinned,
      seed: pinned ? runs[0]?.seed : undefined,
      n: runs.length,
      ok: runs.filter((r) => r.outcome === "ok").length,
      missed: indexes(runs.filter((r) => r.outcome === "check missed")),
      broken: indexes(broke),
      brokenError: broke[0]?.error,
      hunt: huntStats(runs, test),
      battles: battleStats(runs),
    };
  });
}

/** A sweep fails only when a run broke or a pinned playtest failed; missed checks are data. */
export const sweepFailed = (summaries: readonly SweepSummary[]) => summaries.some((s) => s.broken.length > 0 || (s.pinned && s.ok < s.n));

const percent = (k: number, n: number) => (n ? `${((100 * k) / n).toFixed(1)}%` : "n/a");
const ofN = (k: number, n: number) => `${k}/${n} (${percent(k, n)})`;
const seedList = (seeds: readonly number[]) => (seeds.length ? seeds.join(", ") : "none");
const spreadText = (s: Spread | null) => (s ? `mean ${s.mean.toFixed(1)}, min ${s.min}, max ${s.max}` : "n/a");
const framesText = (f: number | null) => (f === null ? "n/a" : `${Math.round(f)} (${(f / 60).toFixed(0)} s)`);

/** The sweep as Markdown (sweep.md, also printed). */
export function formatSweep(summaries: readonly SweepSummary[]): string {
  const lines = ["# Seed sweep", ""];
  for (const s of summaries) {
    lines.push(`## ${s.base}`, "", s.checks, "");
    if (s.pinned) {
      const verdict = s.ok === s.n ? "passed" : s.broken.length ? `run broke: ${s.brokenError}` : "check missed";
      lines.push(`- Pinned, not swept: ran once on ${s.seed === undefined ? "no seed" : `its own seed ${s.seed}`}: ${verdict}`, "");
      continue;
    }
    lines.push(`- N = ${s.n} seeds; ${s.broken.length} broken run(s), seeds: ${seedList(s.broken)}`);
    if (s.brokenError) lines.push(`- First broken run: ${s.brokenError}`);
    lines.push(`- Checks missed: ${s.missed.length}, seeds: ${seedList(s.missed)}`);
    const { hunt: h, battles: b } = s;
    let misses = s.n - s.ok;
    if (h) {
      misses = h.neverMet.length;
      const mid = h.medianMetAt === null ? `beyond ${h.maxEncounters}` : `${h.medianMetAt}`;
      const first = Object.entries(h.firstMet).sort((x, y) => y[1] - x[1]);
      lines.push(
        `- Met ${h.target}: ${ofN(h.met, s.n)}`,
        `- Met within 1..${h.maxEncounters} encounters: ${h.metWithin.join(", ")} (of ${s.n})`,
        `- Median encounter of the first meeting: ${mid}`,
        `- Share of all encounters that were the target: ${ofN(h.targetEncounters, h.encounters)}`,
        `- Mean steps per encounter: ${h.stepsPerEncounter?.toFixed(1) ?? "n/a"}`,
        `- Frames to the first meeting: median ${framesText(h.medianFrames)}, longest ${framesText(h.longestFrames)}`,
        `- First species met: ${first.map(([name, k]) => `${name} ${k}`).join(", ") || "none"}`,
        `- Never met it, seeds: ${seedList(h.neverMet)}`,
      );
    }
    if (b) {
      if (!h) misses = b.notWon.length;
      lines.push(
        `- Wins: ${ofN(b.wins, s.n)}; not won, seeds: ${seedList(b.notWon)}`,
        `- Close wins (one still standing at 1-10% HP): ${b.closeWins} of ${b.wins} wins`,
        `- Player faints: ${spreadText(b.faints)}`,
        `- Turns: ${spreadText(b.turns)}`,
      );
    }
    if (misses === 0 && s.n > 0) lines.push(`- 0 of ${s.n} missed; the true rate could still be about 3/${s.n}`);
    lines.push("");
  }
  return lines.join("\n");
}
