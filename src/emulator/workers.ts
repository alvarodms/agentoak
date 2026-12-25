/**
 * Worker processes for a parallel suite (C444). The parent forks this harness's
 * own entry file with `--worker`; each worker loads the symbol table once, then
 * runs one playtest at a time as the parent asks for them over IPC. Workers
 * only write their playtest's folder and its segments; the parent owns the rest.
 */

import { fork, type ChildProcess } from "node:child_process";
import { loadPlaytestFiles, runPlaytest, type LoadedPlaytest, type PlaytestResult } from "./playtest.js";
import type { RomBuild } from "./session.js";
import { SymbolTable } from "./symbols.js";

export const WORKER_FLAG = "--worker";

/** Everything a worker needs to run one playtest. */
export interface WorkerRequest {
  type: "run";
  file: string;
  build: RomBuild;
  outDir: string;
  segmentsDir: string;
  /** A sweep's seed for this run (C448). */
  seedOverride?: number;
}

type WorkerReply = { type: "result"; result: PlaytestResult } | { type: "error"; error: string };

/** The worker side: answers requests until the parent goes away. */
export function serveWorker(): void {
  let symbols: SymbolTable | undefined;
  const reply = (message: WorkerReply) => process.send?.(message);
  // The parent finished or was killed. Exiting closes the emulator's stdin, which ends it too.
  process.on("disconnect", () => process.exit(0));
  process.on("message", (message: WorkerRequest) => {
    if (message?.type !== "run") return;
    const { file, build, outDir, segmentsDir, seedOverride } = message;
    (async () => {
      const [entry] = loadPlaytestFiles([file]);
      if (!entry?.test) throw new Error(entry?.error ?? `${file}: no playtest`);
      symbols ??= SymbolTable.load(build.elf, build.map);
      return runPlaytest(entry.test, build, { symbols, outDir, segmentsDir, seedOverride });
    })().then(
      (result) => reply({ type: "result", result }),
      (err: unknown) => reply({ type: "error", error: err instanceof Error ? err.message : String(err) }),
    );
  });
}

/** Forks workers of `script` as they are needed and reuses the idle ones. */
export class WorkerPool {
  private readonly idle: ChildProcess[] = [];

  constructor(private readonly script: string) {}

  /** Runs one playtest in a worker. Rejects if the worker reports an error or dies. */
  run(entry: LoadedPlaytest, request: Omit<WorkerRequest, "type" | "file">): Promise<PlaytestResult> {
    const worker = this.takeIdle() ?? this.forkWorker();
    return new Promise((resolve, reject) => {
      const done = () => {
        worker.off("message", onMessage);
        worker.off("exit", onExit);
        worker.off("error", onError);
      };
      const onMessage = (message: WorkerReply) => {
        // tsx sends its own messages over the same channel; only ours carry these types.
        if (message?.type !== "result" && message?.type !== "error") return;
        done();
        this.idle.push(worker);
        if (message.type === "result") resolve(message.result);
        else reject(new Error(message.error));
      };
      // A dead worker is not put back, so the next playtest forks a new one.
      const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
        done();
        reject(new Error(`playtest worker died (${signal ? `signal ${signal}` : `exit code ${code}`})`));
      };
      const onError = (err: Error) => {
        done();
        worker.kill("SIGKILL");
        reject(new Error(`playtest worker failed: ${err.message}`));
      };
      worker.on("message", onMessage);
      worker.on("exit", onExit);
      worker.on("error", onError);
      worker.send({ type: "run", file: entry.file, ...request } satisfies WorkerRequest, (err) => {
        if (err) onError(err);
      });
    });
  }

  /** An idle worker that is still alive, if there is one. */
  private takeIdle(): ChildProcess | undefined {
    for (let worker = this.idle.pop(); worker; worker = this.idle.pop()) if (worker.connected) return worker;
    return undefined;
  }

  private forkWorker(): ChildProcess {
    // execArgv is inherited, so a parent started by tsx forks workers that read TypeScript too.
    const worker = fork(this.script, [WORKER_FLAG]);
    worker.on("error", () => {}); // an error between two playtests must not crash the suite
    return worker;
  }

  /** Lets every idle worker exit. */
  close(): void {
    for (const worker of this.idle.splice(0)) if (worker.connected) worker.disconnect();
  }
}
