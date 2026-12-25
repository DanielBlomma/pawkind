import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { measure } from "./ring";

/**
 * B-168 K2: the outline measure itself, on known outlines on a white page. A gap of 12 px fails, a round 2 px outline
 * at 3.03:1 passes, 2.995:1 fails (no rounding), and a 1 px outline fails on its CSS width.
 */
const cases = [
  { name: "a black outline with a 12 px gap", outline: "3px solid #000", radius: "0", cover: true, pass: false },
  { name: "a round 2 px outline at 3.03:1", outline: "2px solid #949494", radius: "999px", cover: false, pass: true },
  { name: "a 3 px outline at 2.995:1", outline: "3px solid #959595", radius: "8px", cover: false, pass: false },
  { name: "a 1 px black outline", outline: "1px solid #000", radius: "8px", cover: false, pass: false },
  { name: "a round outline at y 100.53 px", outline: "3px solid #000;top:100.53px", radius: "999px", cover: false, pass: true },
];

for (const c of cases) {
  test(`the K2 measure: ${c.name} ${c.pass ? "passes" : "fails"}`, async ({ page, context }) => {
    const cover = c.cover ? '<div style="position:absolute;left:150px;top:90px;width:12px;height:12px;background:#fff"></div>' : "";
    await page.setContent(
      `<style>body{margin:0;background:#fff}button{position:absolute;left:100px;top:100px;width:120px;height:44px;` +
        `border:0;border-radius:${c.radius};background:#ddd}button:focus-visible{outline:${c.outline};outline-offset:2px}` +
        `</style><button>Test</button>${cover}`,
    );
    await page.keyboard.press("Tab");
    const m = await measure(page, await context.newPage());
    expect(m?.name).toBe('button "Test"');
    const passed = (m?.css ?? 0) >= 2 && (m?.gap ?? 99) < 4;
    expect(passed, `CSS ${m?.css} px, worst ${m?.worst}:1, gap ${m?.gap} px`).toBe(c.pass);
  });
}
