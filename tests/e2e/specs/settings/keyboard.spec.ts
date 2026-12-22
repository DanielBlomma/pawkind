import { expect } from "@playwright/test";

import { widths } from "../b6/data";
import { modes, open } from "../b6/modes";
import { expectFocus } from "../b6/order";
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

for (const viewport of widths) {
  for (const mode of modes) {
    test.describe(`${viewport.width} CSS px, ${mode.name}`, () => {
      test.use({ viewport });

      test("a keyboard user reaches the shell and each setting in order, with a visible focus, and uses Space", async ({
        page,
      }) => {
        await open(page, "/en/settings", mode);
        const reached = [];
        for (let i = 0; i < expected.length; i++) reached.push(await tab(page));
        expect(reached.map((control) => control.name)).toEqual(expected);
        expectFocus(reached);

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
