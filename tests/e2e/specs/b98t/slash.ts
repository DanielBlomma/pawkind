import type { Page } from "@playwright/test";

import { headerParts } from "../b98/headerParts";
import { slashBox } from "./slashBox";

/** In the browser: the "/" (the ::before of the BM item) shows with the content "/", a visible colour and size. */
function slashShown() {
  const style = getComputedStyle(document.querySelectorAll("header .shell-language li")[1], "::before");
  const alpha = Number(style.color.match(/[\d.]+/g)![3] ?? 1);
  const visible = style.display !== "none" && style.visibility === "visible" && Number(style.opacity) > 0;
  return style.content === '"/"' && visible && alpha > 0 && parseFloat(style.fontSize) >= 8;
}

/** The header parts of headerParts, with the "/" between EN and BM. The box of "/" is its content box in Chromium. */
export async function fullHeader(page: Page) {
  const header = await page.evaluate(headerParts);
  const slash = { name: "/", box: await slashBox(page), shown: await page.evaluate(slashShown), cuts: [] as string[] };
  header.parts.splice(7, 0, slash);
  return header;
}
