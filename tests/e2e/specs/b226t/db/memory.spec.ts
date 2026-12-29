import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { baseURL } from "../../../webServers";
import { MB, sendChunks } from "../send";

/** The process of the web app under test: the one that listens on its port. */
function webProcess() {
  const line = execFileSync("ss", ["-ltnpH", `sport = :${new URL(baseURL).port}`], { encoding: "utf8" });
  return `/proc/${/pid=(\d+)/.exec(line)?.[1]}`;
}

/** The largest memory of the process since the last reset, in MB. */
const peak = (process: string) => Number(/VmHWM:\s+(\d+)/.exec(readFileSync(`${process}/status`, "utf8"))?.[1]) / 1024;

/**
 * B-226 criterion 1: 300 MB in chunks does not go into the memory of the web app. Before the change, the peak increased
 * by about 950 MB (events) and 1,550 MB. The db folder has one worker, so no other test uses the web app at this time.
 * When one of these tests fails, run each other one alone: a process that is full already can hide an increase.
 */
for (const [method, path, status, text] of [
  ["POST", "/api/species/suggestion", 413, '{"detail":"Too large"}'],
  ["PUT", "/api/shelters/paws-haven-kl/campaigns/milo-vaccines/evidence", 413, '{"detail":"Too large"}'],
  ["PUT", "/api/shelters/paws-haven-kl/page/photo", 413, '{"detail":"Too large"}'],
  ["POST", "/api/events", 204, ""],
] as const) {
  test(`${method} ${path}: 300 MB in chunks does not fill the memory`, async ({ request }) => {
    const web = webProcess();
    writeFileSync(`${web}/clear_refs`, "5"); // The peak starts again at the memory of now.
    const before = peak(web);
    const answer = await sendChunks(path, 300 * MB, { method });
    expect(peak(web) - before, "the increase of the peak in MB").toBeLessThan(100);
    expect(answer).toEqual({ status, text });
    expect((await request.get("/en")).status()).toBe(200);
  });
}
