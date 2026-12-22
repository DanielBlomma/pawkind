import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { pairsOf, svg } from "./fixturePairs";

// As the theme tests (k1k2.spec.ts): an animation does not move a shape between its pictures.
test.use({ contextOptions: { reducedMotion: "reduce" } });

test("K2: a mark in an animation that reduced motion stops gives its pair", async ({ page }) => {
  const style =
    "<style>@keyframes rise { from { transform: translateY(400px) } } .rise { animation: rise 10s paused both }" +
    "@media (prefers-reduced-motion: reduce) { * { animation: none !important } }</style>";
  const mark = svg('<rect x="4" y="4" width="16" height="16" fill="#CCCCCC"/>');
  expect(await pairsOf(page, `${style}<div class="rise">${mark}</div>`)).toEqual(["ui #CCCCCC on #FFFFFF"]);
});

test("K2: a child with inline opacity important is hidden in the picture of the svg with no contents", async ({ page }) => {
  const shapes = '<rect width="24" height="24" fill="#4D2E00" style="opacity:1 !important"/><rect x="8" y="8" width="8" height="8" fill="#fff"/>';
  const pairs = await pairsOf(page, svg(shapes));
  expect(pairs.sort()).toEqual(["ui #4D2E00 on #FFFFFF", "ui #FFFFFF on #4D2E00"]);
});
