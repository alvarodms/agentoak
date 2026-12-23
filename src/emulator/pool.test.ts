import { describe, expect, it } from "vitest";
import { parsePlaytest, type LoadedPlaytest, type PlaytestResult } from "./playtest.js";
import { chainWeights, notRun, ownWeight, runPool } from "./pool.js";
import { segmentProducers } from "./segments.js";

const SCENARIO = { map: "MAP_ROUTE102", x: 22, y: 8 };

/** A loaded playtest with `steps` walks; `saves` adds a saveSegment step, `from` starts it on a segment. */
function pt(name: string, opts: { saves?: string; from?: string; steps?: number; turns?: number } = {}): LoadedPlaytest {
  const steps: object[] = Array.from({ length: opts.steps ?? 1 }, () => ({ walk: "right" }));
  for (let i = 0; i < (opts.turns ?? 0); i++) steps.push({ battleTurns: { move: 1, until: "defeated" } });
  if (opts.saves) steps.push({ saveSegment: opts.saves });
  const json = { name, checks: "x", ...(opts.from ? { fromSegment: opts.from } : { scenario: SCENARIO }), steps };
  return { file: `${name}.json`, name, test: parsePlaytest(json) };
}

const ok = (entry: LoadedPlaytest): PlaytestResult => {
  const { error: _, failedStep: __, ...rest } = notRun(entry, undefined);
  return { ...rest, passed: true };
};
const names = (l: readonly { name: string }[]) => l.map((p) => p.name);
const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

/** Runs `loaded` with a fake exec, logging starts and ends. */
async function run(
  loaded: LoadedPlaytest[],
  opts: { jobs?: number; ms?: Record<string, number>; fails?: string[]; rejects?: string[]; orderError?: string } = {},
) {
  const log: string[] = [];
  const reported: string[] = [];
  const partialSizes: number[] = [];
  let running = 0;
  let peak = 0;
  const results = await runPool(loaded, {
    jobs: opts.jobs ?? 2,
    producers: segmentProducers(loaded),
    orderError: opts.orderError,
    onResult: (r, soFar) => {
      reported.push(r.name);
      partialSizes.push(soFar.length);
    },
    exec: async (entry) => {
      log.push(`start ${entry.name}`);
      peak = Math.max(peak, ++running);
      await sleep(opts.ms?.[entry.name] ?? 1);
      running--;
      log.push(`end ${entry.name}`);
      if (opts.rejects?.includes(entry.name)) throw new Error("worker died");
      return opts.fails?.includes(entry.name) ? { ...notRun(entry, "boom"), failedStep: 0 } : ok(entry);
    },
  });
  return { log, reported, partialSizes, peak, results };
}

describe("runPool", () => {
  it("starts a consumer only after its producer finished, even listed first", async () => {
    const { log, results } = await run([pt("b", { from: "seg" }), pt("a", { saves: "seg" }), pt("c")], { jobs: 3, ms: { a: 20 } });
    expect(log.indexOf("start b")).toBeGreaterThan(log.indexOf("end a"));
    expect(results.every((r) => r.passed)).toBe(true);
  });

  it("fails the whole chain below a failed producer without running it", async () => {
    const loaded = [pt("a", { saves: "one" }), pt("b", { from: "one", saves: "two" }), pt("c", { from: "two" }), pt("d")];
    const { log, results } = await run(loaded, { fails: ["a"] });
    expect(log.filter((l) => l.startsWith("start")).sort()).toEqual(["start a", "start d"]);
    expect(results.map((r) => r.passed)).toEqual([false, false, false, true]);
    expect(results[1]).toMatchObject({ failedStep: -1, error: 'segment "one" missing: producer a did not pass' });
    expect(results[2]).toMatchObject({ failedStep: -1, error: 'segment "two" missing: producer b did not pass' });
  });

  it("fails a consumer nobody produces for, with the reason the order failed", async () => {
    const { results } = await run([pt("lonely", { from: "gone" }), pt("a")], { orderError: "why" });
    expect(results[0]).toMatchObject({ passed: false, failedStep: -1, error: 'segment "gone" missing: no producer playtest (why)' });
    expect(results[1].passed).toBe(true);
  });

  it("fails a segment cycle instead of waiting forever", async () => {
    const loaded = [pt("a", { from: "two", saves: "one" }), pt("b", { from: "one", saves: "two" }), pt("c")];
    const { results } = await run(loaded);
    expect(results.map((r) => r.passed)).toEqual([false, false, true]);
  });

  it("never runs more than `jobs` at once, and does use them all", async () => {
    const loaded = Array.from({ length: 12 }, (_, i) => pt(`t${i}`));
    expect((await run(loaded, { jobs: 3, ms: { t0: 10, t5: 7 } })).peak).toBe(3);
    expect((await run(loaded, { jobs: 1 })).peak).toBe(1);
  });

  it("returns results in input order when they finish in another", async () => {
    const { reported, results } = await run([pt("slow"), pt("mid"), pt("fast")], { jobs: 3, ms: { slow: 40, mid: 20, fast: 1 } });
    expect(reported).toEqual(["fast", "mid", "slow"]);
    expect(names(results)).toEqual(["slow", "mid", "fast"]);
  });

  it("turns a rejecting exec into that playtest's failure only", async () => {
    const { results } = await run([pt("a"), pt("b"), pt("c")], { rejects: ["b"] });
    expect(results.map((r) => r.passed)).toEqual([true, false, true]);
    expect(results[1]).toMatchObject({ failedStep: -1, error: "worker died" });
  });

  it("reports every playtest once, invalid files included and never run", async () => {
    const invalid: LoadedPlaytest = { file: "bad.json", name: "bad", error: "not a playtest" };
    const loaded = [pt("a", { saves: "seg" }), invalid, pt("b", { from: "seg" }), pt("c", { from: "gone" })];
    const { log, reported, partialSizes, results } = await run(loaded);
    expect([...reported].sort()).toEqual(["a", "b", "bad", "c"]);
    expect(partialSizes).toEqual([1, 2, 3, 4]);
    expect(names(results)).toEqual(["a", "bad", "b", "c"]);
    expect(results[1]).toMatchObject({ passed: false, failedStep: -1, error: "not a playtest", file: "bad.json" });
    expect(log).not.toContain("start bad");
  });

  it("starts the heaviest remaining chain first, ties in input order", async () => {
    const loaded = [pt("light"), pt("light2"), pt("heavy", { steps: 5 }), pt("p", { saves: "seg" }), pt("q", { from: "seg", turns: 1 })];
    const { log } = await run(loaded, { jobs: 1 });
    expect(log.filter((l) => l.startsWith("start"))).toEqual(["start p", "start q", "start heavy", "start light", "start light2"]);
  });

  it("finishes at once with nothing to run", async () => {
    expect((await run([])).results).toEqual([]);
  });
});

describe("chainWeights", () => {
  it("counts steps, ten more per battleTurns, and only the heaviest branch below", () => {
    const p = pt("p", { saves: "seg" });
    const loaded = [p, pt("q", { from: "seg", turns: 2 }), pt("r", { from: "seg", steps: 4 })];
    expect(loaded.map(ownWeight)).toEqual([2, 23, 4]);
    expect(chainWeights(loaded, segmentProducers(loaded)).get(p)).toBe(25);
  });
});
