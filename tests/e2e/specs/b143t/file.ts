import { expect, type Page } from "@playwright/test";

import { different, has, marigold } from "./compare";
import type { Size } from "./kit";
import { layout } from "./layout";
import { read } from "./pixels";
import { expectReadable } from "./readable";
import { textsOf } from "./record";

export type Facts = { title: string; progress: string; photo: string; full: number };

/**
 * The downloaded file is a JPEG of the exact size. It has the photo without a stretch, the mark, "Demo", the title, the
 * progress and the bar, and no other text. Each text is readable (readable.ts).
 */
export async function expectFile(page: Page, file: Buffer, size: Size, { title, progress, photo, full }: Facts) {
  const { height, photo: area, box } = layout[size];
  expect([...file.subarray(0, 3)], "a JPEG file").toEqual([0xff, 0xd8, 0xff]);
  const texts = await textsOf(page, file);
  const input = { texts, photo, height, area };
  const real = await read(page, { ...input, jpeg: `data:image/jpeg;base64,${file.toString("base64")}` });
  expect([real.width, real.height]).toEqual([1080, height]);
  const want = await read(page, input);
  expect(texts.map(({ text }) => text).join(" ").replaceAll(" ", " ")).toBe(`PawKind Demo ${title} ${progress}`);
  expect(different(real, want, [0, area[0] + 2, 1080, area[1] - 4]), "the photo").toBeLessThan(0.005);
  expectReadable(real, want, texts, box);
  expect(has(real, [box.x, box.y, 56, 56], marigold), "the paw").toBeGreaterThan(0.2);
  expect(has(real, [box.x, box.y + box.height - 70, box.width, 1], marigold), "the bar").toBeCloseTo(full, 1.5);
}
