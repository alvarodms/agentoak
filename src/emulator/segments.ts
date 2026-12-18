/**
 * Carried-save segments (C432): a playtest with a {"saveSegment": "<name>"} step
 * is that segment's producer; a playtest with "fromSegment": "<name>" consumes
 * it and starts where the producer stopped. The suite runs producers first.
 */

import type { LoadedPlaytest } from "./playtest.js";

/** The segment names a playtest saves. */
export function savedSegments(entry: LoadedPlaytest): string[] {
  return (entry.test?.steps ?? []).flatMap((s) => ("saveSegment" in s ? [s.saveSegment] : []));
}

/** Segment name → the playtest that saves it. Two producers of one name throw. */
export function segmentProducers(loaded: readonly LoadedPlaytest[]): Map<string, LoadedPlaytest> {
  const out = new Map<string, LoadedPlaytest>();
  for (const entry of loaded) {
    for (const name of savedSegments(entry)) {
      const other = out.get(name);
      if (other && other !== entry) throw new Error(`segment "${name}" has two producer playtests: ${other.name}, ${entry.name}`);
      out.set(name, entry);
    }
  }
  return out;
}

/**
 * The playtests with every producer before its consumers, otherwise in the
 * original order. Throws `segment "<name>" has no producer playtest` and
 * `segment cycle: a → b → a`.
 */
export function orderBySegments(loaded: readonly LoadedPlaytest[]): LoadedPlaytest[] {
  const producers = segmentProducers(loaded);
  const out: LoadedPlaytest[] = [];
  const done = new Set<LoadedPlaytest>();
  const visiting: LoadedPlaytest[] = [];
  const visit = (entry: LoadedPlaytest) => {
    if (done.has(entry)) return;
    const at = visiting.indexOf(entry);
    if (at >= 0) throw new Error(`segment cycle: ${[...visiting.slice(at), entry].map((e) => e.name).join(" → ")}`);
    visiting.push(entry);
    const from = entry.test?.fromSegment;
    if (from) {
      const producer = producers.get(from);
      if (!producer) throw new Error(`segment "${from}" has no producer playtest`);
      visit(producer);
    }
    visiting.pop();
    done.add(entry);
    out.push(entry);
  };
  for (const entry of loaded) visit(entry);
  return out;
}

/**
 * `selected` plus, from `all`, every producer its consumers need (transitively),
 * so `--filter segment-proof-2` still runs segment-proof-1 first. A missing
 * producer is left for orderBySegments to report.
 */
export function withSegmentProducers(selected: readonly LoadedPlaytest[], all: readonly LoadedPlaytest[]): LoadedPlaytest[] {
  const producers = segmentProducers([...selected, ...all.filter((a) => !selected.some((s) => s.file === a.file))]);
  const out = [...selected];
  const has = (e: LoadedPlaytest) => out.some((o) => o === e || o.file === e.file);
  for (let i = 0; i < out.length; i++) {
    const from = out[i].test?.fromSegment;
    const producer = from ? producers.get(from) : undefined;
    if (producer && !has(producer)) out.push(producer);
  }
  return out;
}
