import type { Locator } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { bothSizes } from "./box";
import type { Size } from "./types";

/** The names of the files of an animal. */
export const fileNames = (animal: string) => ({
  en: { square: `${animal}-square.jpg`, vertical: `${animal}-vertical.jpg` },
  ms: { square: `${animal}-segi-empat-sama.jpg`, vertical: `${animal}-menegak.jpg` },
});

/** The image part of the Share kit: its preview, its button and its note. */
export function partOf(kit: Locator, size: Size, locale: Loc) {
  const part = kit.locator(".share-image").nth(bothSizes.indexOf(size));
  const button = part.getByRole("button", { name: texts[locale].ShareKit.image[size].download, exact: true });
  return { button, note: part.getByRole("status"), preview: part.getByRole("img") };
}
