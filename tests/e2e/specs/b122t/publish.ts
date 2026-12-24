import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b12t";
import { expectSeen, tipsRegion, type Upload } from "./see";

/** A PNG that the browser draws: one horizontal band for each colour, for example sky and grass with no animal. */
export async function drawn(page: Page, width: number, height: number, colours: string[]): Promise<Upload> {
  const base64 = await page.evaluate(([w, h, list]) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const context = canvas.getContext("2d")!;
    (list as string[]).forEach((colour, i, all) => {
      context.fillStyle = colour;
      context.fillRect(0, Math.floor((i * h) / all.length), w, h);
    });
    return canvas.toDataURL("image/png").split(",")[1];
  }, [width, height, colours] as const);
  return { name: "photo.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

/** In the draft editor, the tips show, and Preview and "Approve and publish" make the card Published. */
export async function publishWithTips(page: Page, locale: Loc, name: string) {
  const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
  await expectSeen(tipsRegion(page, locale).getByRole("listitem").first());
  const preview = main.getByRole("button", { name: t.preview });
  await expect(preview).toBeEnabled();
  await preview.click();
  await main.getByRole("button", { name: t.approve }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  const card = main.getByRole("listitem").filter({ hasText: name });
  await expect(card).toContainText(texts[locale].Shelter.status.published);
  await expectSeen(card);
}
