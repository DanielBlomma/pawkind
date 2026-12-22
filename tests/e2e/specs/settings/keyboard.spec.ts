import { expect } from "@playwright/test";

import { allOn, widths } from "../b6/data";
import { tab } from "../b6/tab";
import { test } from "../consoleErrors";
import { labels } from "./look";

const expected = [
  "Skip to main content",
  "PawKind",
  "Discover",
  "For shelters",
  "For sponsors",
  "How it works",
  "EN English",
  "BM Bahasa Melayu",
  "Donate",
  "Theme",
  ...labels,
];
const modes: [string, Record<string, string>][] = [
  ["standard", {}],
  ["all settings on", allOn],
];

for (const viewport of widths) {
  for (const [mode, storage] of modes) {
    test.describe(`${viewport.width} CSS px, ${mode}`, () => {
      test.use({ viewport });

      test("a keyboard user reaches the shell and each setting in order, with a visible focus, and uses Space", async ({
        page,
      }) => {
        await page.addInitScript((values) => {
          for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
        }, storage);
        await page.goto("/en/settings");
        const reached = [];
        for (let i = 0; i < expected.length; i++) reached.push(await tab(page));
        expect(reached.map((control) => control.name)).toEqual(expected);
        for (const control of reached) expect(control, control.name).toMatchObject({ outline: true, inView: true });

        // The focus is on the last checkbox. Space switches it to the other state, and a second Space switches it back.
        const motion = page.getByRole("checkbox", { name: "Reduced motion" });
        await expect(motion).toBeFocused();
        const on = await motion.isChecked();
        const html = page.locator("html");
        for (const checked of [!on, on]) {
          await page.keyboard.press("Space");
          await expect(motion).toBeChecked({ checked });
          if (checked) await expect(html).toHaveAttribute("data-motion", "reduce");
          else await expect(html).not.toHaveAttribute("data-motion");
        }
      });
    });
  }
}
