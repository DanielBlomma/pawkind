import { writeFileSync } from "node:fs";

import { expect, type Locator, type Page, type TestInfo } from "@playwright/test";

import type { Loc } from "../b19/login";
import { progressText, titleLines } from "./box";
import { download } from "./download";
import { make } from "./make";
import { fileNames } from "./part";
import type { Size } from "./types";

type Now = { id: string; animal: string; title: string; raised: number };

/**
 * One push downloads the image of this size with the title and the raised amount of now. The file has the same bytes as
 * an image that make() makes, and make() records the texts of that image. The page needs serveModules().
 */
export async function expectDownload(page: Page, kit: Locator, size: Size, locale: Loc, now: Now, info: TestInfo) {
  const { name, bytes } = await download(page, kit, size, locale);
  writeFileSync(info.outputPath(`${locale}-${page.viewportSize()?.width}-${name}`), bytes);
  expect(name).toBe(fileNames(now.animal)[locale][size]);
  const made = await make(page, now.id, size, locale);
  expect(titleLines(made).join(" ")).toBe(now.title);
  expect(progressText(made)).toContain(`RM ${now.raised} `);
  expect(bytes.equals(Buffer.from(made.bytes!)), "the file is the image of now").toBe(true);
}
