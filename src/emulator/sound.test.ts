import { describe, expect, it } from "vitest";
import { cryId, cryStartsSince, findCryStart, findSoundStart, markStarts, musicProblem, sePlayerActive, startedIds, type CryPlayerSample, type SePlayerSample } from "./sound.js";
import { MAP_OFFSET, messageBoxes, metatileAddress, parsePlaytest } from "./playtest.js";

const SKETCH = 0x086f0000;
const OTHER = 0x086e0000;
const idle: SePlayerSample = { header: 0, status: 0 };
const playing = (header: number): SePlayerSample => ({ header, status: 0x3 });
const finished = (header: number): SePlayerSample => ({ header, status: 0x80000000 });

describe("sePlayerActive", () => {
  it("needs a track bit and no pause bit", () => {
    expect(sePlayerActive(idle)).toBe(false);
    expect(sePlayerActive(playing(SKETCH))).toBe(true);
    expect(sePlayerActive(finished(SKETCH))).toBe(false);
    expect(sePlayerActive({ header: SKETCH, status: 0x80000001 })).toBe(false);
  });
});

describe("musicProblem (expectMusic, C449)", () => {
  const name = (h: number) => (h === SKETCH ? "MUS_SURF" : "MUS_ABNORMAL_WEATHER");

  it("passes only while the song is playing", () => {
    expect(musicProblem(playing(SKETCH), SKETCH, name)).toBeUndefined();
  });

  it("names the wrong song", () => {
    expect(musicProblem(playing(OTHER), SKETCH, name)).toBe("MUS_ABNORMAL_WEATHER is playing");
  });

  it("does not accept the right song paused or stopped, or silence", () => {
    expect(musicProblem({ header: SKETCH, status: 0x80000003 }, SKETCH, name)).toBe("no music is playing (MUS_SURF is paused)");
    expect(musicProblem(finished(SKETCH), SKETCH, name)).toBe("no music is playing (MUS_SURF is stopped)");
    expect(musicProblem(idle, SKETCH, name)).toBe("no music is playing");
  });

  it("takes MUS_* songs only", () => {
    const step = (song: string) => () => parsePlaytest({ name: "m", checks: "x", scenario: { map: "MAP_ROUTE132", x: 1, y: 2 }, steps: [{ expectMusic: { song } }] });
    expect(step("MUS_SURF")).not.toThrow();
    expect(step("SE_SHINY")).toThrow();
  });
});

describe("findSoundStart", () => {
  it("sees the song appear on a player", () => {
    expect(findSoundStart([idle, idle, idle], [idle, playing(SKETCH), idle], SKETCH)).toBe(1);
  });

  it("ignores other songs", () => {
    expect(findSoundStart([idle, idle, idle], [playing(OTHER), idle, idle], SKETCH)).toBe(-1);
  });

  it("does not count a song that keeps playing", () => {
    expect(findSoundStart([playing(SKETCH), idle, idle], [playing(SKETCH), idle, idle], SKETCH)).toBe(-1);
  });

  it("does not count a song that only stopped", () => {
    expect(findSoundStart([playing(SKETCH), idle, idle], [finished(SKETCH), idle, idle], SKETCH)).toBe(-1);
  });

  it("counts the same song played again after it finished", () => {
    expect(findSoundStart([finished(SKETCH), idle, idle], [playing(SKETCH), idle, idle], SKETCH)).toBe(0);
  });

  it("counts a song that started and finished between two far-apart samples", () => {
    expect(findSoundStart([finished(OTHER), idle, idle], [finished(SKETCH), idle, idle], SKETCH)).toBe(0);
  });

  it("treats a missing earlier sample as a different song", () => {
    expect(findSoundStart([], [playing(SKETCH)], SKETCH)).toBe(0);
  });
});

describe("sound steps", () => {
  const scenario = { map: "MAP_ROUTE102", x: 1, y: 1 };
  it("parses expectSound and expectNoSound with their defaults left out", () => {
    const t = parsePlaytest({
      name: "s",
      checks: "x",
      scenario,
      steps: [{ expectSound: { song: "SE_M_SKETCH" } }, { expectNoSound: { song: "SE_M_SKETCH", frames: 60 } }],
    });
    expect(t.steps).toEqual([{ expectSound: { song: "SE_M_SKETCH" } }, { expectNoSound: { song: "SE_M_SKETCH", frames: 60 } }]);
  });

  it("rejects a song that is not a constant name", () => {
    expect(() => parsePlaytest({ name: "s", checks: "x", scenario, steps: [{ expectSound: { song: "sketch" } }] })).toThrow();
    expect(() => parsePlaytest({ name: "s", checks: "x", scenario, steps: [{ expectNoSound: { song: "SE_M_SKETCH", frames: 0 } }] })).toThrow();
  });

  it("keeps the sound marker out of message box counts", () => {
    expect(messageBoxes(["[sound: SE_M_SKETCH started at +31 frames on gMPlayInfo_SE1]"])).toEqual([]);
  });
});

describe("cries", () => {
  const AZUMARILL = 0x086c30a8 + 183 * 12;
  const REVERSE = 0x086c435c + 183 * 12;
  const MARILL = 0x086c30a8 + 182 * 12;
  const idleCry: CryPlayerSample = { tone: 0, status: 0 };

  it("sees a cry's tone appear on a cry player, plain or reversed", () => {
    expect(findCryStart([idleCry, idleCry], [idleCry, { tone: AZUMARILL, status: 0x3 }], [AZUMARILL, REVERSE])).toBe(1);
    expect(findCryStart([idleCry, idleCry], [{ tone: REVERSE, status: 0x3 }, idleCry], [AZUMARILL, REVERSE])).toBe(0);
  });

  it("counts a cry that already finished (waitmoncry ran inside the talk)", () => {
    expect(findCryStart([idleCry, idleCry], [{ tone: AZUMARILL, status: 0x80000000 }, idleCry], [AZUMARILL, REVERSE])).toBe(0);
  });

  it("ignores another species and a cry that keeps playing", () => {
    expect(findCryStart([idleCry, idleCry], [{ tone: MARILL, status: 0x3 }, idleCry], [AZUMARILL, REVERSE])).toBe(-1);
    const on = { tone: AZUMARILL, status: 0x3 };
    expect(findCryStart([on, idleCry], [on, idleCry], [AZUMARILL, REVERSE])).toBe(-1);
  });

  it("maps species to cry ids like SpeciesToCryId(species - 1)", () => {
    const ids = { celebi: 251, treecko: 277, unown: 201 };
    expect(cryId(184, ids)).toEqual({ id: 183 }); // AZUMARILL
    expect(cryId(252, ids)).toEqual({ id: 200 }); // OLD_UNOWN_B: the Unown cry
    expect(cryId(277, ids)).toEqual({ hoennIndex: 0 }); // TREECKO
  });

  it("parses expectCry and rejects a species that is not a constant", () => {
    const scenario = { map: "MAP_ROUTE102", x: 1, y: 1 };
    const t = parsePlaytest({ name: "c", checks: "x", scenario, steps: [{ expectCry: { species: "SPECIES_AZUMARILL" } }] });
    expect(t.steps).toEqual([{ expectCry: { species: "SPECIES_AZUMARILL" } }]);
    expect(() => parsePlaytest({ name: "c", checks: "x", scenario, steps: [{ expectCry: { species: "azumarill" } }] })).toThrow();
  });

  it("keeps the cry marker out of message box counts", () => {
    expect(messageBoxes(["Same as every evening.", "[cry: SPECIES_AZUMARILL started before this step (since the last cry check) on gPokemonCryMusicPlayers[0]]"])).toEqual([
      "Same as every evening.",
    ]);
  });
});

describe("markStarts (warp)", () => {
  const id = (p: SePlayerSample) => p.header;
  it("blanks the baseline of a player that started a sound between frames, so the next check sees it", () => {
    // Thunder played before the warp and again during it, and has stopped again by the check.
    const base = [finished(SKETCH), idle, idle];
    const marked = markStarts(base, [finished(SKETCH), idle, idle], [playing(SKETCH), idle, idle], id, idle);
    expect(marked).toEqual([idle, idle, idle]);
    expect(findSoundStart(marked, [finished(SKETCH), idle, idle], SKETCH)).toBe(0);
  });

  it("keeps the baseline when nothing started, so a stale header is not a new start", () => {
    const base = [finished(SKETCH), idle, idle];
    const marked = markStarts(base, [finished(SKETCH), idle, idle], [finished(SKETCH), idle, idle], id, idle);
    expect(marked).toEqual(base);
    expect(findSoundStart(marked, [finished(SKETCH), idle, idle], SKETCH)).toBe(-1);
  });

  it("counts a new header that is already playing, but not a stop", () => {
    expect(markStarts([finished(OTHER), idle, idle], [playing(OTHER), idle, idle], [playing(SKETCH), idle, idle], id, idle)[0]).toEqual(idle);
    const base = [playing(SKETCH), idle, idle];
    expect(markStarts(base, [playing(SKETCH), idle, idle], [finished(SKETCH), idle, idle], id, idle)).toEqual(base);
  });
});

describe("startedIds (arrive, C433)", () => {
  const playing = (header: number): SePlayerSample => ({ header, status: 1 });
  const stopped = (header: number): SePlayerSample => ({ header, status: 0 });
  it("reports a new playing header, or the same one restarting, per player", () => {
    expect(startedIds([playing(5), stopped(7)], [playing(9), playing(7)], (p) => p.header)).toEqual([9, 7]);
  });
  it("ignores a song still playing, a stopped one and an empty player", () => {
    expect(startedIds([playing(5), playing(7), stopped(0)], [playing(5), stopped(8), playing(0)], (p) => p.header)).toEqual([undefined, undefined, undefined]);
  });
});

describe("expectNoCry (C440)", () => {
  const PINSIR = 0x086c30a8 + 126 * 12;
  const TAUROS = 0x086c30a8 + 127 * 12;
  const idleCry: CryPlayerSample = { tone: 0, status: 0 };
  const playingCry = (tone: number): CryPlayerSample => ({ tone, status: 0x3 });
  const doneCry = (tone: number): CryPlayerSample => ({ tone, status: 0 });

  it("passes a window where no cry started (idle, or the same cry still playing or finished)", () => {
    expect(cryStartsSince([idleCry, idleCry], [idleCry, idleCry])).toEqual([]);
    expect(cryStartsSince([playingCry(TAUROS), idleCry], [doneCry(TAUROS), idleCry])).toEqual([]);
    expect(cryStartsSince([doneCry(TAUROS), idleCry], [doneCry(TAUROS), idleCry])).toEqual([]);
  });

  it("fails a window where a cry started, even one that already finished", () => {
    expect(cryStartsSince([idleCry, idleCry], [playingCry(PINSIR), idleCry])).toEqual([{ player: 0, tone: PINSIR }]);
    expect(cryStartsSince([doneCry(TAUROS), idleCry], [idleCry, doneCry(PINSIR)])).toEqual([{ player: 1, tone: PINSIR }]);
    expect(cryStartsSince([doneCry(PINSIR), idleCry], [playingCry(PINSIR), idleCry])).toEqual([{ player: 0, tone: PINSIR }]);
  });

  it("with a species, ignores other cries (an ambient wild cry)", () => {
    expect(cryStartsSince([idleCry, idleCry], [playingCry(TAUROS), idleCry], [PINSIR])).toEqual([]);
    expect(cryStartsSince([idleCry, idleCry], [playingCry(TAUROS), playingCry(PINSIR)], [PINSIR])).toEqual([{ player: 1, tone: PINSIR }]);
  });

  it("parses markCries + expectNoCry, and rejects a bad mark name", () => {
    const scenario = { map: "MAP_ROUTE112", x: 1, y: 1 };
    const steps = [{ markCries: "edge" }, { expectNoCry: { sinceMark: "edge" } }, { expectNoCry: { species: "SPECIES_PINSIR_HOENN", frames: 30 } }];
    expect(parsePlaytest({ name: "n", checks: "x", scenario, steps }).steps).toEqual(steps);
    expect(() => parsePlaytest({ name: "n", checks: "x", scenario, steps: [{ markCries: "a b" }] })).toThrow();
    expect(() => parsePlaytest({ name: "n", checks: "x", scenario, steps: [{ expectNoCry: { species: "pinsir" } }] })).toThrow();
  });
});

describe("expectMetatile (C440)", () => {
  it("indexes the backup grid with the 7-tile border, 2 bytes a cell", () => {
    expect(MAP_OFFSET).toBe(7);
    // Route 112 is 40 wide, so the backup grid is 54 wide; tile 34,46 is cell (46+7)*54 + (34+7) = 2903.
    expect(metatileAddress(0x02031000, 54, 34, 46)).toBe(0x02031000 + 2903 * 2);
    expect(metatileAddress(0x02031000, 54, 0, 0)).toBe(0x02031000 + (7 * 54 + 7) * 2);
  });

  it("parses a number or a hex string id, and rejects others", () => {
    const scenario = { map: "MAP_ROUTE112", x: 1, y: 1 };
    const steps = [{ expectMetatile: { x: 34, y: 46, id: "0x207" } }, { expectMetatile: { x: 35, y: 46, id: 519 } }];
    expect(parsePlaytest({ name: "m", checks: "x", scenario, steps }).steps).toEqual(steps);
    expect(() => parsePlaytest({ name: "m", checks: "x", scenario, steps: [{ expectMetatile: { x: 1, y: 1, id: "AshGrass" } }] })).toThrow();
    expect(() => parsePlaytest({ name: "m", checks: "x", scenario, steps: [{ expectMetatile: { x: 1, y: 1, id: 0x400 } }] })).toThrow();
  });
});
