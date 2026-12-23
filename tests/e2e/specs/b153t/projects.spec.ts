import { execFileSync } from "node:child_process";

import { expect, test } from "@playwright/test";

import config from "../../playwright.config";

// plan-b153: the merge of main gave a conflict in the donations regex. Each spec in a db folder changes the shared
// demo data, so it must run in the donations project (one at a time) and never in the parallel chromium project.
const e2e = `${import.meta.dirname}/../..`;
const dbSpecs = execFileSync("git", ["ls-files", "specs"], { cwd: e2e })
  .toString()
  .split("\n")
  .filter((path) => /\/db\/(.*\/)?[^/]+\.spec\.ts$/.test(path));

function project(name: string): RegExp {
  const found = config.projects?.find((p) => p.name === name);
  const rule = name === "donations" ? found?.testMatch : found?.testIgnore;
  if (!(rule instanceof RegExp)) throw new Error(`The ${name} project has no regex rule`);
  return rule;
}

test("each db spec runs in the donations project and not in the chromium project", () => {
  expect(dbSpecs.length).toBeGreaterThan(0);
  const donations = project("donations");
  const chromium = project("chromium");
  expect(dbSpecs.filter((path) => !donations.test(path))).toEqual([]);
  expect(dbSpecs.filter((path) => !chromium.test(path))).toEqual([]);
});
