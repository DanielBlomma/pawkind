import type { Page } from "@playwright/test";

import type { Input } from "./input";

export function touch(page: Page): Input {
  return {
    press: (target) => target.tap(),
    pick: (radio) => radio.tap(),
    async write(field, text) {
      await field.tap();
      // A virtual keyboard gives the text. It does not move the focus.
      await page.keyboard.insertText(text);
    },
    async choose(select, label) {
      await select.tap();
      // Headless Chromium shows no native picker, so the test selects the option as the picker does.
      await select.selectOption({ label });
    },
    async file(target, file) {
      const chooser = page.waitForEvent("filechooser");
      await target.tap();
      await (await chooser).setFiles(file);
    },
  };
}
