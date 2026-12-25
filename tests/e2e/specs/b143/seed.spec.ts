import { writeFileSync } from "node:fs";

import { expect } from "@playwright/test";

import { locales } from "../b19/login";
import { test } from "../consoleErrors";
import { bothSizes, expectInFreePart, photoArea, progressText, sizes, titleLines } from "./box";
import { make } from "./make";
import { serveModules } from "./modules";
import { near, pixels } from "./pixels";

/** B-143: the two images of a seed campaign have the facts of its campaign page, in the language of the page. */
for (const locale of locales) {
  for (const size of bothSizes) {
    test(`${locale}: the ${size} image shows the drawing, the title, the progress, the mark and the label`, async ({ page }, info) => {
      await serveModules(page);
      await page.goto(`/${locale}/campaigns/milo-vaccines`);
      const made = await make(page, "milo-vaccines", size, locale);
      expect(made).toMatchObject({ result: "image", type: "image/jpeg" });
      writeFileSync(info.outputPath(`${size}-${locale}.jpg`), Buffer.from(made.bytes!));

      const [width, height] = sizes[size];
      const black = size === "square" ? height - 20 : 20;
      const picture = await pixels(page, made, [[20, photoArea[size].y + 20], [20, black]]);
      expect([picture.width, picture.height]).toEqual([width, height]);
      expect(near(picture.colors[0], [251, 235, 203]), "the background of the drawing").toBe(true);
      expect(near(picture.colors[1], [0, 0, 0]), "black").toBe(true);

      const main = page.getByRole("main");
      expect(titleLines(made).join(" ")).toBe(await main.getByRole("heading", { level: 1 }).innerText());
      await expect(main.locator(".campaign-progress-text")).toHaveText(progressText(made));
      expect(made.drawn.map(({ text }) => text)).toEqual(expect.arrayContaining(["PawKind", "Demo"]));
      expectInFreePart(made, size);
    });
  }
}
