import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { cases } from "./cases";
import { edges } from "./edges";
import { markup } from "./markup";
import { measure } from "./ring";
import { passes } from "./tiles";

/** B-168 K2: the outline measure itself, on known outlines (cases.ts), with the rules of check(). */
for (const c of [...cases, ...edges, ...markup]) {
  test(`the K2 measure: ${c.name} ${c.pass ? "passes" : "fails"}`, async ({ page, context }) => {
    const layers = c.layers.map(([x, y, w, h, a = 1]) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:rgba(255,255,255,${a})"></div>`);
    await page.setContent(
      `<style>body{margin:0;background:#fff}button{position:absolute;left:100px;top:100px;width:120px;height:44px;` +
        `border:0;border-radius:${c.radius};background:#ddd}:focus-visible{outline:${c.outline};outline-offset:2px}` +
        `</style>${"html" in c ? c.html : "<button>Test</button>"}${layers.join("")}`,
    );
    await page.keyboard.press("Tab");
    const m = await measure(page, await context.newPage());
    expect(m, "a control has the focus").not.toBeNull();
    expect(m && passes(m), `${m?.css} px, worst ${m?.worst}:1, ${m?.failed} px below 3:1`).toBe(c.pass);
  });
}
