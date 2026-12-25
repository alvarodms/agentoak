/**
 * Sound effect checks for playtests (expectSound / expectNoSound).
 *
 * The m4a engine plays sound effects on three music players, gMPlayInfo_SE1..SE3
 * (struct MusicPlayerInfo, include/gba/m4a_internal.h). Each starts with
 * `songHeader` (u32, offset 0: the song playing or last played) and `status`
 * (u32, offset 4: bits 0-15 are the tracks still playing, bit 31 is "paused").
 * A song name like "SE_M_SKETCH" is a gSongTable index (include/constants/songs.h);
 * each gSongTable entry is 8 bytes, u32 header + u16 ms + u16 me.
 */

import type { EmulatorSession } from "./session.js";

/** One SE music player at one moment. */
export interface SePlayerSample {
  header: number;
  status: number;
}

export const SE_PLAYERS = ["gMPlayInfo_SE1", "gMPlayInfo_SE2", "gMPlayInfo_SE3"] as const;
const SONG_TABLE_ENTRY_SIZE = 8;
const MUSICPLAYER_STATUS_TRACK = 0xffff;
const MUSICPLAYER_STATUS_PAUSE = 0x80000000;

/** True while the player has tracks playing and is not paused. */
export function sePlayerActive(p: SePlayerSample): boolean {
  return (p.status & MUSICPLAYER_STATUS_TRACK) !== 0 && ((p.status & MUSICPLAYER_STATUS_PAUSE) >>> 0) === 0;
}

/**
 * Index of the SE player on which `header` started between two samples, or -1.
 * A start is: the player now holds `header` and, before, it held another song, or held this one
 * stopped and now plays it. A new header counts even if it has already finished, so two samples
 * far apart still see a sound that played in between (m4a sets header and tracks together).
 */
export function findSoundStart(prev: readonly SePlayerSample[], cur: readonly SePlayerSample[], header: number): number {
  for (let i = 0; i < cur.length; i++) {
    const before = prev[i];
    const now = cur[i];
    if (now.header !== header) continue;
    if (!before || before.header !== header) return i;
    if (!sePlayerActive(before) && sePlayerActive(now)) return i;
  }
  return -1;
}

/** Reads songHeader and status of the three SE players. */
export async function sampleSePlayers(s: EmulatorSession): Promise<SePlayerSample[]> {
  const out: SePlayerSample[] = [];
  for (const name of SE_PLAYERS) {
    const buf = await s.read(s.symbols.address(name), 8);
    out.push({ header: buf.readUInt32LE(0), status: buf.readUInt32LE(4) });
  }
  return out;
}

/** The SongHeader address gSongTable gives a song constant, e.g. "SE_M_SKETCH". */
export async function songHeaderAddress(s: EmulatorSession, song: string): Promise<number> {
  const id = s.constant(song);
  return s.readU32(s.symbols.address("gSongTable") + id * SONG_TABLE_ENTRY_SIZE);
}

/*
 * Pokémon cries (expectCry). PlayCry_* (src/sound.c) plays no gSongTable song: SetPokemonCryTone
 * (src/m4a.c) points gPokemonCrySongs[i].tone at the species' ToneData in gCryTable (12 bytes each) or,
 * for the reversed modes, gCryTable_Reverse, and starts player gPokemonCryMusicPlayers[i] on it;
 * MPlayStart copies that pointer into the player's `tone` (struct MusicPlayerInfo offset 0x30). So a cry
 * is identified by the player's tone, not its header. (waitmoncry's IsCryFinished zeroes
 * gPokemonCrySongs once the cry ends; the player's copy stays, so a cry is still seen after its talk.)
 */
export const MAX_POKEMON_CRIES = 2;
const MUSICPLAYER_TONE = 0x30;
const TONE_DATA_SIZE = 12;

/** One cry player at one moment: the player's tone pointer and status. */
export interface CryPlayerSample {
  tone: number;
  status: number;
}

/** Index of the cry player on which one of `tones` started between two samples, or -1 (findSoundStart's rule). */
export function findCryStart(prev: readonly CryPlayerSample[], cur: readonly CryPlayerSample[], tones: readonly number[]): number {
  return findSoundStart(
    prev.map((p) => ({ header: tones.includes(p.tone) ? 1 : 0, status: p.status })),
    cur.map((p) => ({ header: tones.includes(p.tone) ? 1 : 0, status: p.status })),
    1,
  );
}

/**
 * SpeciesToCryId (src/pokemon.c) on `species - 1`, as PlayCryInternal passes it: the cry id, or for
 * Treecko onwards the gSpeciesIdToCryId index to read it from.
 */
export function cryId(species: number, ids: { celebi: number; treecko: number; unown: number }): { id: number } | { hoennIndex: number } {
  const s = species - 1;
  if (s <= ids.celebi - 1) return { id: s };
  if (s < ids.treecko - 1) return { id: ids.unown - 1 };
  return { hoennIndex: s - (ids.treecko - 1) };
}

/**
 * expectNoCry (C440): the cry players on which a cry started between a mark and now, with the tone it
 * started. A start is findSoundStart's rule per player: a new non-zero tone (it stays after the cry ends,
 * so a finished cry still counts), or the same tone going from stopped to playing. `tones` keeps only
 * starts of those tones (one species); omit it for any cry. Blind spot: the mark's own tone replayed and
 * finished again in between.
 */
export function cryStartsSince(
  mark: readonly CryPlayerSample[],
  now: readonly CryPlayerSample[],
  tones?: readonly number[],
): { player: number; tone: number }[] {
  const out: { player: number; tone: number }[] = [];
  for (const [i, cur] of now.entries()) {
    if (cur.tone === 0 || (tones && !tones.includes(cur.tone))) continue;
    if (findCryStart([mark[i]], [cur], [cur.tone]) === 0) out.push({ player: i, tone: cur.tone });
  }
  return out;
}

/** Reads the tone pointer and status of each cry player (stride from the symbol's size). */
export async function sampleCryPlayers(s: EmulatorSession): Promise<CryPlayerSample[]> {
  const players = s.symbols.get("gPokemonCryMusicPlayers");
  const out: CryPlayerSample[] = [];
  for (let i = 0; i < MAX_POKEMON_CRIES; i++) {
    const buf = await s.read(players.address + i * (players.size / MAX_POKEMON_CRIES), MUSICPLAYER_TONE + 4);
    out.push({ tone: buf.readUInt32LE(MUSICPLAYER_TONE), status: buf.readUInt32LE(4) });
  }
  return out;
}

/** The ToneData addresses a species' cry can start with: [gCryTable entry, gCryTable_Reverse entry]. */
export async function cryToneAddresses(s: EmulatorSession, species: string): Promise<number[]> {
  const ids = { celebi: s.constant("SPECIES_CELEBI"), treecko: s.constant("SPECIES_TREECKO"), unown: s.constant("SPECIES_UNOWN") };
  const c = cryId(s.constant(species), ids);
  const cry = "id" in c ? c.id : await s.readU16(s.symbols.address("gSpeciesIdToCryId") + c.hoennIndex * 2);
  return ["gCryTable", "gCryTable_Reverse"].map((t) => s.symbols.address(t) + cry * TONE_DATA_SIZE);
}

/**
 * For checks across a step that runs many frames unwatched (warp): `baseline` is the sample the next
 * expectSound/expectCry compares against. Each player on which any sound started between two consecutive
 * frame samples `prev` → `cur` (a new header/tone, or stopped → playing) gets a blank baseline entry
 * (0, idle), so the next check sees that sound as started even if a later frame leaves the same header
 * stopped. Players with no start keep their baseline entry.
 */
export function markStarts<T extends { status: number }>(baseline: readonly T[], prev: readonly T[], cur: readonly T[], id: (p: T) => number, blank: T): T[] {
  return baseline.map((b, i) => {
    const before = prev[i];
    const now = cur[i];
    if (!before || !now) return b;
    const active = (p: T) => sePlayerActive({ header: 0, status: p.status });
    const started = active(now) && (id(before) !== id(now) || !active(before));
    return started ? blank : b;
  });
}

/*
 * Arrival records (C433 `arrive`): every sound that starts, named. Music plays on gMPlayInfo_BGM (same
 * MusicPlayerInfo header/status as the SE players); a header is named by a reverse lookup over
 * include/constants/songs.h ids → gSongTable headers, a cry tone by gCryTable index → species.
 */
export const BGM_PLAYER = "gMPlayInfo_BGM";

/** Reads songHeader and status of the music player. */
export async function sampleBgmPlayer(s: EmulatorSession): Promise<SePlayerSample> {
  const buf = await s.read(s.symbols.address(BGM_PLAYER), 8);
  return { header: buf.readUInt32LE(0), status: buf.readUInt32LE(4) };
}

/**
 * expectMusic (C449): undefined while the music player `p` is playing the song with `header`, else what it is
 * doing instead. `name` turns a header into a song name. Pure.
 */
export function musicProblem(p: SePlayerSample, header: number, name: (header: number) => string): string | undefined {
  if (sePlayerActive(p)) return p.header === header ? undefined : `${name(p.header)} is playing`;
  if (p.header === 0) return "no music is playing";
  const paused = (p.status & MUSICPLAYER_STATUS_TRACK) !== 0;
  return `no music is playing (${name(p.header)} is ${paused ? "paused" : "stopped"})`;
}

/**
 * For each player, the id (header or tone) that started between two consecutive frame samples, or
 * undefined: a new id that is playing, or the same id going from stopped to playing (markStarts' rule).
 */
export function startedIds<T extends { status: number }>(prev: readonly T[], cur: readonly T[], id: (p: T) => number): (number | undefined)[] {
  return cur.map((now, i) => {
    const before = prev[i];
    const active = (p: T) => sePlayerActive({ header: 0, status: p.status });
    if (!active(now) || id(now) === 0) return undefined;
    return !before || id(before) !== id(now) || !active(before) ? id(now) : undefined;
  });
}

/** Reverse lookups for arrival sounds: SE/MUS header address → name, cry tone address → "CRY SPECIES_X". */
export interface SoundNames {
  song(header: number): string;
  cry(tone: number): string;
}

const soundNameCache = new WeakMap<EmulatorSession, SoundNames>();

/** Builds (once per session) the header and tone reverse lookups. */
export async function soundNames(s: EmulatorSession, songsHeader: string): Promise<SoundNames> {
  const cached = soundNameCache.get(s);
  if (cached) return cached;
  const ids = new Map<number, string>();
  for (const m of songsHeader.matchAll(/^\s*#define\s+((?:SE|MUS|PH)_[A-Z0-9_]+)\s+(0x[0-9A-Fa-f]+|\d+)\b/gm)) {
    const id = Number(m[2]);
    if (id < 0x7fff && !ids.has(id)) ids.set(id, m[1]);
  }
  const count = Math.max(...ids.keys()) + 1;
  const table = await s.read(s.symbols.address("gSongTable"), count * SONG_TABLE_ENTRY_SIZE);
  const songs = new Map<number, string>();
  for (const [id, name] of ids) {
    const header = table.readUInt32LE(id * SONG_TABLE_ENTRY_SIZE);
    if (!songs.has(header)) songs.set(header, name);
  }
  // Cry ids: species 1..CELEBI cry as species-1; TREECKO onwards through gSpeciesIdToCryId.
  const cryOwner = new Map<number, number>();
  const treecko = s.constant("SPECIES_TREECKO");
  const celebi = s.constant("SPECIES_CELEBI");
  for (let species = 1; species <= celebi; species++) cryOwner.set(species - 1, species);
  const toCry = s.symbols.get("gSpeciesIdToCryId");
  const hoenn = await s.read(toCry.address, toCry.size);
  for (let i = 0; i + 1 < hoenn.length; i += 2) {
    const cry = hoenn.readUInt16LE(i);
    if (!cryOwner.has(cry)) cryOwner.set(cry, treecko + i / 2);
  }
  const tables = ["gCryTable", "gCryTable_Reverse"].map((t) => s.symbols.address(t));
  const names: SoundNames = {
    song: (header) => songs.get(header) ?? `song@0x${header.toString(16)}`,
    cry: (tone) => {
      for (const base of tables) {
        const offset = tone - base;
        if (offset >= 0 && offset % TONE_DATA_SIZE === 0) {
          const species = cryOwner.get(offset / TONE_DATA_SIZE);
          if (species !== undefined) return `CRY ${s.speciesName(species)}`;
        }
      }
      return `cry@0x${tone.toString(16)}`;
    },
  };
  soundNameCache.set(s, names);
  return names;
}
