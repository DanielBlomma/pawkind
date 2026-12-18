/**
 * B-6: the accessibility settings, as a user uses them in the running app.
 * The folder is self-contained, so it can also run against the code before the settings existed.
 * Set PROOF_DIR to save the screenshots of the proof.
 */
import { expect, test as base } from "@playwright/test";

/** Each test fails on a console error or a page error. */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await use(errors);
      expect(errors, "console and page errors").toEqual([]);
    },
    { auto: true },
  ],
});
