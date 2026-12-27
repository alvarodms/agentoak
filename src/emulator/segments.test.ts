import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAG_ITEMS_COUNT, parsePlaytest, pocketQuantity, SAVEBLOCK1_ITEMS, type LoadedPlaytest } from "./playtest.js";
import { PLAYTESTS_DIR } from "./run-playtests.js";
import { orderBySegments, withSegmentProducers } from "./segments.js";
import { LAYOUT_COUNT, LAYOUT_EXTRA } from "./state.js";

const SCENARIO = { map: "MAP_ROUTE102", x: 22, y: 8 };
const WALK = { walk: "right" };

/** A loaded playtest: `saves` adds a saveSegment step, `from` replaces the scenario with fromSegment. */
function pt(name: string, opts: { saves?: string; from?: string } = {}): LoadedPlaytest {
  const steps: object[] = [WALK];
  if (opts.saves) steps.push({ saveSegment: opts.saves });
  const json = { name, checks: "x", ...(opts.from ? { fromSegment: opts.from } : { scenario: SCENARIO }), steps };
  return { file: `${name}.json`, name, test: parsePlaytest(json) };
}
const names = (l: readonly LoadedPlaytest[]) => l.map((p) => p.name);

describe("orderBySegments", () => {
  it("moves a producer listed after its consumer in front of it, keeping the rest in order", () => {
    const loaded = [pt("a"), pt("b-consumer", { from: "seg" }), pt("c"), pt("d-producer", { saves: "seg" }), pt("e")];
    expect(names(orderBySegments(loaded))).toEqual(["a", "d-producer", "b-consumer", "c", "e"]);
  });

  it("leaves an already ordered chain alone, through two segments", () => {
    const loaded = [pt("p1", { saves: "one" }), pt("p2", { from: "one", saves: "two" }), pt("p3", { from: "two" })];
    expect(names(orderBySegments(loaded))).toEqual(["p1", "p2", "p3"]);
    expect(names(orderBySegments([...loaded].reverse()))).toEqual(["p1", "p2", "p3"]);
  });

  it("throws when no playtest saves the segment", () => {
    expect(() => orderBySegments([pt("lonely", { from: "nowhere" })])).toThrow('segment "nowhere" has no producer playtest');
  });

  it("throws on a cycle, naming it", () => {
    const loaded = [pt("a", { from: "y", saves: "x" }), pt("b", { from: "x", saves: "y" })];
    expect(() => orderBySegments(loaded)).toThrow("segment cycle: a → b → a");
  });

  it("throws when two playtests save the same segment", () => {
    expect(() => orderBySegments([pt("a", { saves: "s" }), pt("b", { saves: "s" })])).toThrow('segment "s" has two producer playtests: a, b');
  });

  it("keeps invalid files in place", () => {
    const bad: LoadedPlaytest = { file: "bad.json", name: "bad", error: "nope" };
    expect(names(orderBySegments([bad, pt("a")]))).toEqual(["bad", "a"]);
  });
});

describe("withSegmentProducers", () => {
  it("pulls the producer chain of a filtered consumer into the run", () => {
    const all = [pt("p1", { saves: "one" }), pt("p2", { from: "one", saves: "two" }), pt("p3", { from: "two" }), pt("other")];
    const run = orderBySegments(withSegmentProducers([all[2]], all));
    expect(names(run)).toEqual(["p1", "p2", "p3"]);
  });

  it("adds nothing for a playtest without fromSegment, and nothing twice", () => {
    const all = [pt("p1", { saves: "one" }), pt("p2", { from: "one" })];
    expect(names(withSegmentProducers([all[1]], all))).toEqual(["p2", "p1"]);
    expect(names(withSegmentProducers([all[0], all[1]], all))).toEqual(["p1", "p2"]);
    expect(names(withSegmentProducers([pt("solo")], all))).toEqual(["solo"]);
  });
});

describe("segment schema", () => {
  it("rejects scenario and fromSegment together", () => {
    const json = { name: "both", checks: "x", scenario: SCENARIO, fromSegment: "seg", steps: [WALK] };
    expect(() => parsePlaytest(json)).toThrow("mutually exclusive");
  });

  it("needs one of scenario or fromSegment", () => {
    expect(() => parsePlaytest({ name: "none", checks: "x", steps: [WALK] })).toThrow("needs a scenario or fromSegment");
    expect(parsePlaytest({ name: "carried", checks: "x", fromSegment: "proof-route102", steps: [WALK] }).fromSegment).toBe("proof-route102");
  });

  it("validates segment names on both sides", () => {
    const step = (saveSegment: string) => ({ name: "s", checks: "x", scenario: SCENARIO, steps: [{ saveSegment }] });
    expect(parsePlaytest(step("proof-route102")).steps[0]).toEqual({ saveSegment: "proof-route102" });
    for (const bad of ["Proof", "has space", "a/b", "", "under_score"]) {
      expect(() => parsePlaytest(step(bad))).toThrow();
      expect(() => parsePlaytest({ name: "c", checks: "x", fromSegment: bad, steps: [WALK] })).toThrow();
    }
  });

  it("parses expectPartyCount and expectBallCount", () => {
    const steps = [{ expectPartyCount: 2 }, { expectBallCount: { ball: "ITEM_POKE_BALL", count: 4 } }];
    expect(parsePlaytest({ name: "c", checks: "x", scenario: SCENARIO, steps }).steps).toEqual(steps);
    expect(() => parsePlaytest({ name: "c", checks: "x", scenario: SCENARIO, steps: [{ expectPartyCount: 7 }] })).toThrow();
    expect(() => parsePlaytest({ name: "c", checks: "x", scenario: SCENARIO, steps: [{ expectBallCount: { ball: "POKE_BALL", count: 1 } }] })).toThrow();
  });
});

describe("expectItemCount", () => {
  it("parses an item and a count", () => {
    const parse = (expectItemCount: unknown) => parsePlaytest({ name: "c", checks: "x", scenario: SCENARIO, steps: [{ expectItemCount }] });
    expect(parse({ item: "ITEM_STAR_PIECE", count: 0 }).steps).toEqual([{ expectItemCount: { item: "ITEM_STAR_PIECE", count: 0 } }]);
    expect(() => parse({ item: "STAR_PIECE", count: 0 })).toThrow();
    expect(() => parse({ item: "ITEM_STAR_PIECE", count: -1 })).toThrow();
  });

  const INCLUDE = path.join(path.dirname(PLAYTESTS_DIR), "include");
  it.skipIf(!fs.existsSync(INCLUDE))("reads the ITEMS pocket where include/global.h puts it", () => {
    const globalH = fs.readFileSync(path.join(INCLUDE, "global.h"), "utf8");
    const offset = globalH.match(/\/\*0x([0-9A-Fa-f]+)\*\/ struct ItemSlot bagPocket_Items\[BAG_ITEMS_COUNT\]/)?.[1] ?? "";
    expect(parseInt(offset, 16)).toBe(SAVEBLOCK1_ITEMS);
    const constants = fs.readFileSync(path.join(INCLUDE, "constants", "global.h"), "utf8");
    expect(Number(constants.match(/#define BAG_ITEMS_COUNT (\d+)/)?.[1])).toBe(BAG_ITEMS_COUNT);
  });
});

describe("pocketQuantity", () => {
  it("decodes quantities XORed with the save's encryption key and sums every slot", () => {
    const key = 0x12345678;
    const pocket = Buffer.alloc(16 * 4);
    const slot = (i: number, id: number, qty: number) => {
      pocket.writeUInt16LE(id, i * 4);
      pocket.writeUInt16LE((qty ^ key) & 0xffff, i * 4 + 2);
    };
    slot(0, 4, 5);
    slot(1, 1, 1);
    slot(2, 4, 2);
    expect(pocketQuantity(pocket, key, 4)).toBe(7);
    expect(pocketQuantity(pocket, key, 1)).toBe(1);
    expect(pocketQuantity(pocket, key, 3)).toBe(0);
  });

  // global.h's /*0xAC*/ comment on encryptionKey is stale in this hack (it sits at 0xB8), so the ROM reports
  // the offset itself: an entry appended to gPlaytestLayout, read from LAYOUT_EXTRA.
  const PLAYTEST_H = path.join(path.dirname(PLAYTESTS_DIR), "include", "playtest.h");
  it.skipIf(!fs.existsSync(PLAYTEST_H))("LAYOUT_EXTRA mirrors the appended include/playtest.h layout entries", () => {
    const body = fs.readFileSync(PLAYTEST_H, "utf8").match(/enum PlaytestLayoutField\s*\{([^}]*)\}/)?.[1] ?? "";
    const members = body.replace(/\/\/.*$/gm, "").split(",").map((m) => m.trim()).filter(Boolean);
    expect(members.indexOf("PLAYTEST_LAYOUT_SAVEBLOCK2_ENCRYPTION_KEY")).toBe(LAYOUT_EXTRA.saveBlock2EncryptionKey);
    expect(LAYOUT_EXTRA.saveBlock2EncryptionKey).toBeGreaterThanOrEqual(LAYOUT_COUNT);
  });
});
