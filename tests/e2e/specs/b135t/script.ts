import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { expect } from "@playwright/test";

const file = (name: string) => new URL(name, import.meta.url).pathname;
type Scene = { time: [number, number]; page: string; spoken: string; steps: string[] };
const run = ["run", "--locked", "--project", file("../../../../ml"), "python", file("readScript.py")];
const scenes: Record<string, Scene> = JSON.parse(execFileSync("uv", run, { stdio: "pipe" }).toString());

// The numbered steps that the scenes of this folder do. When a step of the script changes, change its action first,
// then this list.
const done: Record<string, string[]> = JSON.parse(readFileSync(file("steps.json"), "utf8"));

/** The scene of docs/demo-video-script.md with this number. Its numbered steps are the steps that the test does. */
export function sceneOf(number: number) {
  const scene = scenes[number];
  expect(scene?.steps, `the steps of scene ${number}`).toEqual(done[number]);
  return scene;
}
