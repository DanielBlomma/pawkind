import type { Page } from "@playwright/test";

import { test } from "../../consoleErrors";
import { SceneClock } from "../clock";
import { cost, sponsor } from "../company";
import { donor } from "../donor";
import { settings } from "../look";
import { moderator } from "../moderator";
import { need } from "../need";
import { model, safety } from "../public";
import { shelter } from "../shelter";

// B-135: docs/demo-video-script.md. Each test does the steps of one scene in a new browser profile with no login.
type Play = (page: Page, clock: SceneClock) => Promise<unknown>;
const scenes: [string, [number, Play][]][] = [
  ["scene 1", [[1, need]]],
  ["scene 2", [[2, donor]]],
  ["scenes 3 and 4, in one tab", [[3, shelter], [4, moderator]]],
  ["scene 5", [[5, settings]]],
  ["scene 6", [[6, model]]],
  ["scene 7", [[7, sponsor]]],
  ["scene 8", [[8, cost]]],
  ["scene 9", [[9, safety]]],
];
// 1280x720 is the size of the recording: there the voice gives the time of each step. 390 does the same steps.
const sizes = [{ width: 1280, height: 720 }, { width: 390, height: 844 }];

for (const viewport of sizes) {
  test.describe(`${viewport.width}`, () => {
    test.use({ viewport });
    for (const [name, parts] of scenes) {
      test(`${name}: the steps fit in the time, and the page shows what the voice says`, async ({ page }) => {
        test.setTimeout(90_000);
        for (const [number, play] of parts) {
          const clock = new SceneClock(page, number, viewport.width === 1280);
          await play(page, clock);
          clock.end();
        }
      });
    }
  });
}
