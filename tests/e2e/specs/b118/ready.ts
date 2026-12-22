import type { ChildProcess } from "node:child_process";

/**
 * Waits for "Ready" of the new process. It fails when the process does not start, or stops first (for example, on a
 * used port).
 */
export function ready(child: ChildProcess) {
  return new Promise<void>((done, fail) => {
    child.stdout?.on("data", (chunk) => String(chunk).includes("Ready") && done());
    child.once("exit", (code) => fail(new Error(`The web app stopped (${code})`)));
    child.once("error", fail);
  });
}
