import type { Locator, Page } from "@playwright/test";

import type { Input } from "./input";

const focused = (target: Locator) => target.evaluateAll((all: Element[]) => all.includes(document.activeElement!)).catch(() => false);

/** Presses Tab until one element of the target has the focus. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 150; i++) {
    await page.keyboard.press("Tab");
    if (await focused(target)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

export function keys(page: Page): Input {
  return {
    async press(target) {
      await tabTo(page, target);
      const link = await target.evaluate((element) => element.tagName === "A");
      await page.keyboard.press(link ? "Enter" : "Space");
    },
    async pick(radio) {
      const name = await radio.getAttribute("name");
      await tabTo(page, page.locator(`input[type="radio"][name="${name}"]`));
      while (!(await focused(radio))) await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Space");
    },
    async write(field, text) {
      await tabTo(page, field);
      // The text goes after the text that the field has.
      await page.keyboard.press("ControlOrMeta+End");
      await page.keyboard.type(text);
    },
    async choose(select, label) {
      await tabTo(page, select);
      await page.keyboard.type(label);
    },
    async file(target, file) {
      const chooser = page.waitForEvent("filechooser");
      await this.press(target);
      await (await chooser).setFiles(file);
    },
  };
}

