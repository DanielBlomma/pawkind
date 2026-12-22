import { expect, type Page } from "@playwright/test";

import { addTextGroups } from "./groups";

const masks = "[data-pk-mask]";
export type Field = { name: string; texts: string[] };

/** The name and the text groups of each API data field (all, or those of the selector), in page order. */
export async function maskedFields(page: Page, selector = masks): Promise<Field[]> {
  await addTextGroups(page);
  return page
    .locator(selector)
    .evaluateAll((list) => list.map((e) => ({ name: e.getAttribute("data-pk-mask") ?? "", texts: window.pkTexts(e) })));
}

/** The photos and the bars keep the app contents, so only their names must agree. */
function shape(fields: Field[]) {
  return fields.map((f) => (/photo|bar/.test(f.name) ? f.name : `${f.name}: ${f.texts.length} texts`));
}

/**
 * The app must have the same mask names in the same order, and the same number of text groups in each field. Then
 * the reference text goes into the first text node of each group (the other nodes of the group become empty), so
 * that the API text does not change the height. The elements, the styles, the photos and the bars of the app stay.
 */
export async function copyFields(page: Page, ref: Field[], selector = masks) {
  expect(shape(await maskedFields(page, selector))).toEqual(shape(ref));
  await page.locator(selector).evaluateAll((list, fields) => {
    for (const [i, e] of list.entries()) {
      if (/photo|bar/.test(fields[i].name)) continue;
      for (const [j, group] of window.pkTextGroups(e).entries()) {
        for (const [k, node] of group.entries()) node.data = k === 0 ? fields[i].texts[j] : "";
      }
    }
  }, ref);
}
