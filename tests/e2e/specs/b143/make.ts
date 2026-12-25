import type { Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import type { Drawn, Made, Size } from "./types";

/** Makes the share image in the page, as useShareImage does, and records each text that it draws. */
export function make(page: Page, id: string, size: Size, locale: Loc): Promise<Made> {
  const { demoLabel: demo, progress: template } = texts[locale].Campaign;
  return page.evaluate(async ({ id, size, locale, demo, template }) => {
    const lib = "/__module/apps/web/lib";
    const { makeShareImage } = await import(`${lib}/shareImage/makeShareImage`);
    const { formatMoney } = await import(`${lib}/money`);
    const drawn: Drawn[] = [];
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
      drawn.push({ text, x, y, width: this.measureText(text).width, font: this.font });
      fillText.call(this, text, x, y);
    };
    const progress = ({ raised, target }: { raised: number; target: number }) => {
      const full = raised / target;
      const text = template.replace("{raised}", formatMoney(raised, locale)).replace("{target}", formatMoney(target, locale));
      const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(full);
      return { text: text.replace("{percent}", percent), full: Math.min(full, 1) };
    };
    const blob = await makeShareImage(id, size, { locale, demo, progress });
    CanvasRenderingContext2D.prototype.fillText = fillText;
    if (!(blob instanceof Blob)) return { result: String(blob), drawn };
    const bytes = [...new Uint8Array(await blob.arrayBuffer())];
    return { result: "image", type: blob.type, bytes, drawn };
  }, { id, size, locale, demo, template });
}
