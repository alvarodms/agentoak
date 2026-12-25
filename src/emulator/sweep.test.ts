import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { POKEEMERALD_DIR } from "../utils/paths.js";
import { checkHunt, loadPlaytests, parsePlaytest, pathCloses, type HuntRecord, type LoadedPlaytest, type PlaytestResult } from "./playtest.js";
import { notRun } from "./pool.js";
import { classifyRun, expandSweep, formatSweep, mixSeed, parseSeeds, summarizeSweep, sweepFailed, sweepResult, type SweepEntry } from "./sweep.js";

const PINSIR = "SPECIES_PINSIR_HOENN";
const NUMEL = "SPECIES_NUMEL";
const HUNT = { wildHunt: { path: ["left", "right"], species: PINSIR, maxEncounters: 3 } };
const SEEDED = [{ expectPlayer: { x: 1 } }, { seedRng: 9 }, HUNT, { expectHunt: { metBy: 2 } }];

function pt(name: string, extra: object = {}): LoadedPlaytest {
  const json = { name, checks: "x", scenario: { map: "MAP_ROUTE112", x: 1, y: 2 }, steps: SEEDED, ...extra };
  return { file: `${name}.json`, name, test: parsePlaytest(json) };
}

const hunt = (...met: string[]): HuntRecord => ({
  species: PINSIR,
  encounters: met.map((species, i) => ({ species, level: 20, steps: 10 * (i + 1), frame: 600 * (i + 1) })),
  metAt: met.includes(PINSIR) ? met.indexOf(PINSIR) + 1 : null,
  steps: 10 * met.length,
  frames: 600 * met.length,
});

const passed = (entry: SweepEntry, over: Partial<PlaytestResult> = {}): PlaytestResult => {
  const { error: _, failedStep: __, ...rest } = notRun(entry, undefined);
  return { ...rest, passed: true, ...over };
};
const failed = (entry: SweepEntry, failedStep: number, over: Partial<PlaytestResult> = {}) =>
  passed(entry, { passed: false, failedStep, error: `step ${failedStep} went wrong`, ...over });

describe("parseSeeds", () => {
  it("reads single seeds, ranges and lists, each index once", () => {
    expect(parseSeeds("7")).toEqual([7]);
    expect(parseSeeds("1-4")).toEqual([1, 2, 3, 4]);
    expect(parseSeeds("1-3,9,2")).toEqual([1, 2, 3, 9]);
    expect(parseSeeds("1-50")).toHaveLength(50);
  });

  it("throws on anything else", () => {
    for (const bad of [undefined, "", "0", "0-3", "5-1", "1.5", "-3", "a", "1-", "1,,2", "1-2-3", "1e3"]) {
      expect(() => parseSeeds(bad), String(bad)).toThrow(/--seeds needs whole numbers/);
    }
  });
});

describe("mixSeed", () => {
  it("gives distinct u32 values over indexes 1-1000", () => {
    const seeds = Array.from({ length: 1000 }, (_, i) => mixSeed(i + 1));
    expect(new Set(seeds).size).toBe(1000);
    expect(seeds.every((s) => Number.isInteger(s) && s >= 0 && s <= 0xffffffff)).toBe(true);
  });

  it("never changes: old sweep records name these seeds", () => {
    expect(mixSeed(1)).toBe(1684164658);
  });
});

describe("expandSweep", () => {
  it("runs an opted-in playtest once per seed and any other once on its own seed", () => {
    const entries = expandSweep([pt("a", { sweep: true }), pt("b")], [1, 7]);
    expect(entries.map((e) => [e.name, e.base, e.seedIndex, e.seedOverride])).toEqual([
      ["a@s1", "a", 1, mixSeed(1)],
      ["a@s7", "a", 7, mixSeed(7)],
      ["b", "b", undefined, undefined],
    ]);
  });

  it("refuses playtests with carried saves", () => {
    const saves = pt("saver", { sweep: true, steps: [...SEEDED, { saveSegment: "s" }] });
    expect(() => expandSweep([saves], [1])).toThrow(/saver.*saveSegment or fromSegment/);
    expect(() => expandSweep([pt("taker", { scenario: undefined, fromSegment: "s" })], [1])).toThrow(/taker/);
  });

  it("keeps an invalid file as an entry that fails", () => {
    expect(expandSweep([{ file: "bad.json", name: "bad", error: "nope" }], [1, 2])).toHaveLength(1);
  });
});

describe("classifyRun", () => {
  const [entry] = expandSweep([pt("a", { sweep: true })], [1]);
  const at = (step: number) => classifyRun(failed(entry, step), entry.test);

  it("tells a missed check from a broken run", () => {
    expect(classifyRun(passed(entry), entry.test)).toBe("ok");
    expect(at(3)).toBe("check missed");
    expect(at(2)).toBe("run broke");
    expect(at(-1)).toBe("run broke");
  });

  it("calls an expectation that fails before the seed a broken run: no seed caused it", () => {
    expect(at(0)).toBe("run broke");
  });
});

describe("summarizeSweep", () => {
  const entries = expandSweep([pt("a", { sweep: true }), pt("pin")], [1, 2, 3, 4]);
  const results = [
    passed(entries[0], { hunts: [hunt(PINSIR)] }),
    failed(entries[1], 3, { hunts: [hunt(NUMEL, NUMEL, PINSIR)] }),
    failed(entries[2], 3, { hunts: [hunt(NUMEL, NUMEL, NUMEL)] }),
    // Broke after it had met the target: it stays in N and counts as not met.
    failed(entries[3], 2, { hunts: [hunt(PINSIR)] }),
    passed(entries[4]),
  ].map((r, i) => sweepResult(entries[i], r));
  const [swept, pinned] = summarizeSweep(entries, results);

  it("counts a miss and a broken run in N", () => {
    expect(swept).toMatchObject({ n: 4, ok: 1, missed: [2, 3], broken: [4], pinned: false });
    expect(swept.hunt).toMatchObject({
      met: 2,
      metWithin: [1, 1, 2],
      medianMetAt: null, // 1, 3, never, never
      encounters: 7,
      targetEncounters: 2,
      stepsPerEncounter: 10,
      medianFrames: 1200, // 600 and 1800
      longestFrames: 1800,
      firstMet: { [PINSIR]: 1, [NUMEL]: 2 },
      neverMet: [3, 4],
    });
  });

  it("reports the pinned playtest's own seed", () => {
    expect(pinned).toMatchObject({ pinned: true, seed: 9, n: 1, ok: 1 });
    expect(results[1]).toMatchObject({ name: "a@s2", seedIndex: 2, seed: mixSeed(2) });
  });

  it("fails only on a broken run or a failed pinned playtest", () => {
    expect(sweepFailed([swept])).toBe(true);
    expect(sweepFailed([{ ...swept, broken: [] }])).toBe(false);
    expect(sweepFailed([pinned])).toBe(false);
    expect(sweepFailed([{ ...pinned, ok: 0 }])).toBe(true);
  });

  it("prints N, the broken seeds, the unlucky seeds and the pinned line", () => {
    const text = formatSweep([swept, pinned]);
    expect(text).toContain("N = 4 seeds; 1 broken run(s), seeds: 4");
    expect(text).toContain("Met SPECIES_PINSIR_HOENN: 2/4 (50.0%)");
    expect(text).toContain("Met within 1..3 encounters: 1, 1, 2 (of 4)");
    expect(text).toContain("Median encounter of the first meeting: beyond 3");
    expect(text).toContain("Never met it, seeds: 3, 4");
    expect(text).toContain("Pinned, not swept: ran once on its own seed 9: passed");
    expect(text).not.toMatch(/3\/4 *$|could still be/m);
  });

  it("does not let zero misses read as a certainty", () => {
    const [e] = expandSweep([pt("lucky", { sweep: true })], [1]);
    const text = formatSweep(summarizeSweep([e], [sweepResult(e, passed(e, { hunts: [hunt(PINSIR)] }))]));
    expect(text).toContain("0 of 1 missed; the true rate could still be about 3/1");
    expect(text).not.toMatch(/always/i);
  });

  it("summarizes battles by wins, faints and turns", () => {
    const es = expandSweep([pt("b", { sweep: true, steps: [{ seedRng: 1 }] })], [1, 2]);
    const battle = (outcome: "win" | "loss", playerFaints: number, turns: number) => ({
      battleSummaries: [{ index: 0, outcome, playerFaints, turns, opponentFaints: 0, foeKOOrder: [], foeKOTurns: [], foeMoveFirstTurn: {} }],
    });
    const rs = [passed(es[0], battle("win", 1, 4)), passed(es[1], battle("loss", 3, 9))].map((r, i) => sweepResult(es[i], r));
    const [s] = summarizeSweep(es, rs);
    expect(s.battles).toEqual({ wins: 1, notWon: [2], closeWins: 0, faints: { mean: 2, min: 1, max: 3 }, turns: { mean: 6.5, min: 4, max: 9 } });
    expect(formatSweep([s])).toContain("Wins: 1/2 (50.0%); not won, seeds: 2");
  });
});

describe("closeWins", () => {
  it("counts wins with a survivor at 1-10% HP: not losses, broken runs, fainted Pokémon or 11%", () => {
    const es = expandSweep([pt("c", { sweep: true, steps: [{ seedRng: 1 }] })], [1, 2, 3, 4, 5, 6]);
    const battle = (outcome: "win" | "loss", playerEndHpPercent: number[]) => ({
      battleSummaries: [{ index: 0, outcome, playerFaints: 0, turns: 5, opponentFaints: 0, foeKOOrder: [], foeKOTurns: [], foeMoveFirstTurn: {}, playerEndHpPercent }],
    });
    const rs = [
      passed(es[0], battle("win", [100, 1, 100])),
      passed(es[1], battle("win", [0, 10, 40])),
      passed(es[2], battle("win", [0, 11, 100])),
      passed(es[3], battle("loss", [5, 0, 0])),
      failed(es[4], 0, battle("win", [2, 100, 100])),
      passed(es[5], battle("win", [0, 0, 100])),
    ].map((r, i) => sweepResult(es[i], r));
    const [s] = summarizeSweep(es, rs);
    expect(s.battles).toMatchObject({ wins: 4, closeWins: 2, notWon: [4, 5] });
    expect(formatSweep([s])).toContain("Close wins (one still standing at 1-10% HP): 2 of 4 wins");
  });
});

describe("wildHunt and expectHunt", () => {
  it("needs a path that ends where it starts", () => {
    expect(pathCloses(["left", "up", "up", "left", "down", "down", "right", "right"])).toBe(true);
    expect(pathCloses(["left", "up", "right"])).toBe(false);
    const open = { wildHunt: { ...HUNT.wildHunt, path: ["left", "left", "right"] } };
    expect(() => pt("open", { steps: [open] })).toThrow(/path must end on the tile it starts from/);
  });

  it("needs exactly one seedRng step in a sweep playtest", () => {
    expect(() => pt("none", { sweep: true, steps: [HUNT] })).toThrow(/exactly one seedRng/);
    expect(() => pt("two", { sweep: true, steps: [{ seedRng: 1 }, { seedRng: 2 }] })).toThrow(/exactly one seedRng/);
    expect(() => pt("unswept", { steps: [HUNT] })).not.toThrow();
  });

  it("checks the last hunt and prints what it saw", () => {
    const met = hunt(NUMEL, PINSIR);
    expect(checkHunt({ metBy: 2 }, met)).toBeNull();
    expect(checkHunt({ met: true }, met)).toBeNull();
    expect(checkHunt({ metBy: 1 }, met)).toMatch(/by encounter 1, but met it at encounter 2; saw SPECIES_NUMEL Lv20/);
    expect(checkHunt({ met: false }, met)).toMatch(/expected not to meet/);
    expect(checkHunt({ met: false }, hunt(NUMEL))).toBeNull();
    expect(checkHunt({ metBy: 5 }, hunt(NUMEL))).toMatch(/never met it/);
    expect(checkHunt({ met: true }, undefined)).toMatch(/no wildHunt step ran/);
    expect(() => pt("both", { steps: [{ expectHunt: { met: true, metBy: 1 } }] })).toThrow();
    expect(() => pt("neither", { steps: [{ expectHunt: {} }] })).toThrow();
  });
});

describe("experiment files", () => {
  it("are all valid sweep playtests, so a broken one fails here and not in the suite", () => {
    const dir = path.join(POKEEMERALD_DIR, "scripts", "data", "experiments");
    const loaded = loadPlaytests([dir]);
    expect(loaded.length).toBe(fs.readdirSync(dir).length);
    for (const { file, test } of loaded) {
      expect(test.sweep, file).toBe(true);
      expect(path.basename(file, ".json")).toBe(test.name);
    }
  });
});
