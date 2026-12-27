/**
 * Replays scripted playtests against the built ROM.
 *
 *   npm run playtest                          # every file in pokeemerald/playtests/
 *   npm run playtest -- path/a.json dir/      # chosen files or directories
 *   npm run playtest -- --filter skeptic      # names containing "skeptic"
 *   npm run playtest -- --jobs 1              # one at a time, in this process
 *   npm run playtest -- a.json --seeds 1-50   # seed sweep: a playtest marked "sweep": true, once per seed
 *
 * Runs one playtest per CPU core at once unless --jobs says otherwise
 * (pool.ts orders them, workers.ts runs them in worker processes).
 *
 * Needs a built ROM (make in pokeemerald/) and mgba-driver (on PATH in the
 * runner image, or MGBA_DRIVER=...). Writes report.md, report.json and
 * per-test screenshots to artifacts/playtests/ (gitignored; CI uploads it as
 * a short-lived artifact). While it runs, report.partial.json holds the
 * results so far; report.json only ever describes a complete run. Exits 1 if
 * any playtest failed, 2 if nothing could run.
 *
 * A seed sweep (sweep.ts, C448) writes sweep.md, sweep.json and the per-run
 * folders to artifacts/playtests-sweep/ and never touches artifacts/playtests/.
 * It exits 1 only if a run broke or a pinned playtest failed: a missed check is
 * a count in the table, not a failure.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ARTIFACTS_DIR, POKEEMERALD_DIR } from "../utils/paths.js";
import { loadPlaytestFiles, runPlaytest, type LoadedPlaytest, type PlaytestResult } from "./playtest.js";
import { runPool, type PoolOptions } from "./pool.js";
import { orderBySegments, segmentProducers, withSegmentProducers } from "./segments.js";
import { driverBinary } from "./driver.js";
import { defaultBuild, type RomBuild } from "./session.js";
import { expandSweep, formatSweep, parseSeeds, summarizeSweep, sweepFailed, sweepResult, type SweepEntry, type SweepResult, type SweepSummary } from "./sweep.js";
import { SymbolTable } from "./symbols.js";
import { serveWorker, WORKER_FLAG, WorkerPool } from "./workers.js";

export const PLAYTESTS_DIR = path.join(POKEEMERALD_DIR, "playtests");
export const PLAYTEST_OUT_DIR = path.join(ARTIFACTS_DIR, "playtests");

export const SWEEP_OUT_DIR = path.join(ARTIFACTS_DIR, "playtests-sweep");

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const SLOWEST = 10;

export function formatReport(results: PlaytestResult[]): string {
  const failed = results.filter((r) => !r.passed);
  const lines = [
    `# Playtest report`,
    "",
    `${results.length - failed.length}/${results.length} passed.`,
    "",
    "| | Playtest | Checks | Frames | Time |",
    "|---|---|---|---|---|",
    ...results.map((r) => `| ${r.passed ? "✅" : "❌"} | \`${r.name}\` | ${r.checks.replace(/\|/g, "\\|")} | ${r.frames} | ${seconds(r.ms)} |`),
  ];
  if (results.length > SLOWEST) {
    const slowest = [...results].sort((a, b) => b.ms - a.ms).slice(0, SLOWEST);
    const total = results.reduce((sum, r) => sum + r.ms, 0);
    lines.push(
      "",
      "## Ten slowest playtests",
      "",
      `Run times add up to ${seconds(total)}; with several jobs the suite takes less.`,
      "",
      "| Playtest | Time | Frames |",
      "|---|---|---|",
      ...slowest.map((r) => `| \`${r.name}\` | ${seconds(r.ms)} | ${r.frames} |`),
    );
  }
  for (const r of failed) {
    lines.push(
      "",
      `## ❌ ${r.name}`,
      "",
      `- **Checks:** ${r.checks}`,
      `- **File:** \`${r.file ?? "?"}\``,
      `- **Failed at:** ${r.failedStep === -1 ? "before the first step (boot or invalid file)" : `step ${r.failedStep}`}`,
      `- **Error:** ${r.error}`,
    );
    if (r.transcripts.length) {
      lines.push("", "Dialogue seen:", "", "```text", ...r.transcripts.flat().map((t) => t.replace(/\n/g, " / ")), "```");
    }
  }
  return lines.join("\n") + "\n";
}

/** Problems that stop every playtest, phrased as what to do about them. */
export function preflight(build: RomBuild, driver = driverBinary()): string[] {
  const problems: string[] = [];
  const missing = [build.rom, build.elf, build.map].filter((f) => !fs.existsSync(f));
  if (missing.length) {
    problems.push(
      `No built ROM (missing ${missing.map((f) => path.basename(f)).join(", ")}). ` +
        `Build first: (cd pokeemerald && make -j"$(nproc)")`,
    );
  }
  try {
    execFileSync(driver, [], { input: "quit\n", stdio: ["pipe", "ignore", "ignore"], timeout: 5000 });
  } catch {
    problems.push(`The emulator (${driver}) is not available. It is built into the runner image; locally set MGBA_DRIVER.`);
  }
  return problems;
}

export interface SuiteOptions {
  /** Files or directories. Default: pokeemerald/playtests/. */
  inputs?: string[];
  /** Only playtests whose name contains this. */
  filter?: string;
  outDir?: string;
  build?: RomBuild;
  /** Playtests to run at once. 1 (the default) runs them in this process, more in worker processes. */
  jobs?: number;
  /** Called as each playtest finishes: heaviest chains start first, so not in the report's order. */
  onResult?: (result: PlaytestResult) => void;
}

export interface SuiteRun {
  /** Empty when nothing stopped the run. */
  problems: string[];
  results: PlaytestResult[];
}

/**
 * Runs playtests and writes report.md, report.json and screenshots to
 * `outDir`. An invalid playtest file counts as a failed playtest. Problems
 * that stop every playtest (no ROM, no emulator) come back in `problems`.
 */
export async function runSuite(opts: SuiteOptions = {}): Promise<SuiteRun> {
  const outDir = opts.outDir ?? PLAYTEST_OUT_DIR;
  const pool = loadPlaytestFiles(opts.inputs?.length ? opts.inputs : [PLAYTESTS_DIR]);
  const selected = pool.filter((p) => !opts.filter || p.name.includes(opts.filter));
  if (selected.length === 0) return { problems: [], results: [] };
  // A selected consumer pulls its producer chain in (from the inputs, else from pokeemerald/playtests/).
  // One load over inputs + folder, so a file passed explicitly is not loaded a second time (C439 uniqueFiles).
  const all = opts.inputs?.length ? loadPlaytestFiles([...opts.inputs, PLAYTESTS_DIR]) : pool;
  let loaded: LoadedPlaytest[];
  let orderError: string | undefined;
  try {
    loaded = orderBySegments(withSegmentProducers(selected, all));
  } catch (err) {
    // A missing producer or a cycle fails its consumers (step -1 below), never the whole suite.
    orderError = (err as Error).message;
    loaded = selected;
  }

  const build = opts.build ?? defaultBuild();
  const problems = preflight(build);
  if (problems.length) return { problems, results: [] };

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const segmentsDir = path.join(outDir, "segments");
  let producers = new Map<string, LoadedPlaytest>();
  try {
    producers = segmentProducers(loaded);
  } catch (err) {
    orderError ??= (err as Error).message;
  }
  const partial = path.join(outDir, "report.partial.json");
  const results = await runEntries(loaded, {
    build,
    outDir,
    segmentsDir,
    jobs: opts.jobs ?? 1,
    producers,
    orderError,
    onResult: (result, soFar) => {
      writeJson(partial, soFar);
      opts.onResult?.(result);
    },
  });

  writeJson(path.join(outDir, "report.json"), results);
  fs.writeFileSync(path.join(outDir, "report.md"), formatReport(results));
  fs.rmSync(partial, { force: true });
  return { problems: [], results };
}

interface RunEntriesOptions extends Omit<PoolOptions, "exec"> {
  build: RomBuild;
  outDir: string;
  segmentsDir: string;
}

/** Runs the entries on the pool, in this process for one job and in worker processes for more. */
async function runEntries(loaded: readonly LoadedPlaytest[], opts: RunEntriesOptions): Promise<PlaytestResult[]> {
  const { build, outDir, segmentsDir, ...pool } = opts;
  const workers = pool.jobs > 1 ? new WorkerPool(fileURLToPath(import.meta.url)) : undefined;
  const symbols = workers ? undefined : SymbolTable.load(build.elf, build.map);
  try {
    return await runPool(loaded, {
      ...pool,
      exec: async (entry) => {
        const { seedOverride } = entry as Partial<SweepEntry>;
        const runOpts = { outDir: path.join(outDir, entry.name), segmentsDir, seedOverride };
        const result = await (workers ? workers.run(entry, { build, ...runOpts }) : runPlaytest(entry.test!, build, { symbols, ...runOpts }));
        return { ...result, name: entry.name }; // a sweep's entries are named playtest@s7
      },
    });
  } finally {
    workers?.close();
  }
}

export interface SweepOptions extends Omit<SuiteOptions, "onResult"> {
  seeds: readonly number[];
  onResult?: (result: SweepResult) => void;
}

export interface SweepRun {
  problems: string[];
  summaries: SweepSummary[];
  results: SweepResult[];
}

/** Runs each `"sweep": true` playtest once per seed and the others once; writes sweep.md and sweep.json to `outDir`. */
export async function runSweep(opts: SweepOptions): Promise<SweepRun> {
  const outDir = opts.outDir ?? SWEEP_OUT_DIR;
  const loaded = loadPlaytestFiles(opts.inputs?.length ? opts.inputs : [PLAYTESTS_DIR]);
  const entries = expandSweep(loaded.filter((p) => !opts.filter || p.name.includes(opts.filter)), opts.seeds);
  if (entries.length === 0) return { problems: [], summaries: [], results: [] };
  const build = opts.build ?? defaultBuild();
  const problems = preflight(build);
  if (problems.length) return { problems, summaries: [], results: [] };

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, ".gitignore"), "*\n"); // the repo's own .gitignore covers only artifacts/playtests/

  const byName = new Map(entries.map((e) => [e.name, e]));
  const raw = await runEntries(entries, {
    build,
    outDir,
    segmentsDir: path.join(outDir, "segments"),
    jobs: opts.jobs ?? 1,
    producers: new Map(),
    onResult: (result) => opts.onResult?.(sweepResult(byName.get(result.name)!, result)),
  });
  const results = raw.map((result, i) => sweepResult(entries[i], result));
  const summaries = summarizeSweep(entries, results);
  writeJson(path.join(outDir, "sweep.json"), { seeds: opts.seeds, summaries, results });
  fs.writeFileSync(path.join(outDir, "sweep.md"), formatSweep(summaries));
  return { problems: [], summaries, results };
}

/** Writes the whole file or nothing, so a run killed mid-write leaves the previous one readable. */
function writeJson(file: string, value: unknown): void {
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2));
  fs.renameSync(`${file}.tmp`, file);
}

async function main(): Promise<void> {
  const started = Date.now();
  const args = process.argv.slice(2);
  let filter: string | undefined;
  let jobs = os.availableParallelism();
  let seeds: number[] | undefined;
  const inputs: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--filter") filter = args[++i];
    else if (args[i] === "--seeds") seeds = parseSeeds(args[++i]);
    else if (args[i] === "--jobs") {
      jobs = Number(args[++i]);
      if (!Number.isInteger(jobs) || jobs < 1) throw new Error("--jobs needs a whole number, 1 or more");
    } else inputs.push(args[i]);
  }

  if (seeds) {
    if (!inputs.length && !filter) throw new Error("--seeds needs at least one playtest file or --filter: it does not sweep the whole suite");
    return sweepMain({ inputs, filter, jobs, seeds }, started);
  }

  const { problems, results } = await runSuite({
    inputs,
    filter,
    jobs,
    onResult: (r) => {
      const where = r.passed ? "" : ` — step ${r.failedStep}: ${r.error}`;
      console.log(`${r.passed ? "✓" : "✗"} ${r.name} (${r.frames} frames, ${r.ms} ms)${where}`);
      for (const note of r.notes ?? []) console.log(`    ${note}`);
    },
  });
  if (problems.length) {
    for (const p of problems) console.error(p);
    process.exitCode = 2;
    return;
  }
  if (results.length === 0) {
    console.log("No playtests to run.");
    return;
  }
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\n${results.length - failed}/${results.length} passed in ${seconds(Date.now() - started)} (${jobs} job${jobs === 1 ? "" : "s"}). Report: ${path.relative(process.cwd(), PLAYTEST_OUT_DIR)}/report.md`);
  process.exitCode = failed ? 1 : 0;
}

async function sweepMain(opts: SweepOptions, started: number): Promise<void> {
  const { problems, summaries, results } = await runSweep({
    ...opts,
    onResult: (r) => {
      const hunt = r.hunts?.at(-1);
      const met = hunt ? `, ${hunt.metAt === null ? `not met in ${hunt.encounters.length}` : `met at ${hunt.metAt}`}` : "";
      console.log(`${r.name}: ${r.outcome}${met} (${r.frames} frames, ${r.ms} ms)${r.error ? ` — step ${r.failedStep}: ${r.error}` : ""}`);
    },
  });
  if (problems.length) {
    for (const p of problems) console.error(p);
    process.exitCode = 2;
    return;
  }
  if (results.length === 0) {
    console.log("No playtests to run.");
    return;
  }
  console.log(`\n${formatSweep(summaries)}`);
  console.log(`${results.length} runs in ${seconds(Date.now() - started)} (${opts.jobs} jobs). Report: ${path.relative(process.cwd(), SWEEP_OUT_DIR)}/sweep.md`);
  process.exitCode = sweepFailed(summaries) ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv[2] === WORKER_FLAG) serveWorker();
  else main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 2;
  });
}
