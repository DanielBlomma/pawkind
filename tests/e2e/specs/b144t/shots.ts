import { writeFileSync } from "node:fs";

import { expect, type Locator } from "@playwright/test";

import { expectSeen } from "../b122t/see";
import type { Form } from "./form";

const widths = [
  [1280, 800],
  [390, 844],
] as const;

/**
 * The element is seen at 1280 and 390 CSS px, and the page has no horizontal scroll. It gives a full page picture at
 * each width. The test writes the pictures only after all its checks (writeShots).
 */
export async function shots(f: Form, seen: Locator) {
  const pictures = new Map<number, Buffer>();
  for (const [width, height] of widths) {
    await f.page.setViewportSize({ width, height });
    await seen.scrollIntoViewIfNeeded();
    await expectSeen(seen);
    const scroll = await f.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(scroll).toBeLessThanOrEqual(0);
    pictures.set(width, await f.page.screenshot({ fullPage: true }));
  }
  return pictures;
}

/** Writes the pictures to BEVIS_DIR as name-1280.png and name-390.png, only when it is set. */
export function writeShots(name: string, pictures: Map<number, Buffer>, only?: number) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  for (const [width, picture] of pictures) if (!only || only === width) writeFileSync(`${dir}/${name}-${width}.png`, picture);
}
