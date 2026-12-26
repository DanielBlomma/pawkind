import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { readClock, startClock } from "./clock";
import { expectPhotoAndTips, openForm } from "./parts";
import { phonePhoto } from "./phone";

/** K2: a normal phone photo, the same on a slow processor (a simulation), and a very large photo. */
const cases = [
  { name: "12 megapixels", size: [4000, 3000], slow: 1 },
  { name: "12 megapixels, processor 4x slower", size: [4000, 3000], slow: 4 },
  { name: "48 megapixels", size: [8000, 6000], slow: 1 },
] as const;

for (const locale of locales) {
  for (const { name, size: [width, height], slow } of cases) {
    test(`${locale}: K2 the tips show within 5 seconds, with a busy text: ${name}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const parts = await openForm(page, locale);
      const file = await phonePhoto(page, width, height);
      expect(file.buffer.length).toBeGreaterThan(3_000_000);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: slow });
      await startClock(page, parts);
      await parts.s.input.setInputFiles(file);
      const time = await readClock(page);
      const megabytes = (file.buffer.length / 1e6).toFixed(1);
      test.info().annotations.push({ type: "K2", description: `${locale} ${name}, ${megabytes} MB: ${JSON.stringify(time)}` });
      expect(time).toMatchObject({ shows: "tips", next: true });
      expect(time.ms).toBeLessThan(5000);
      expect(time.busyFrames).toBeGreaterThan(0);
      await expectPhotoAndTips(parts, "phone.jpg");
    });
  }
}
