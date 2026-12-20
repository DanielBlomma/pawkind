import { expect, type Page } from "@playwright/test";

const masks = "[data-pk-mask]";
export type Field = { name: string; texts: string[] };

/** The name and the text nodes of each API data field, in page order. */
export function maskedFields(page: Page): Promise<Field[]> {
  return page.locator(masks).evaluateAll((list) => {
    const texts = (e: Element) => {
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      const out: string[] = [];
      while (walk.nextNode()) if (walk.currentNode.textContent?.trim()) out.push(walk.currentNode.textContent);
      return out;
    };
    return list.map((e) => ({ name: e.getAttribute("data-pk-mask") ?? "", texts: texts(e) }));
  });
}

/**
 * The app must have the same mask names in the same order. Then the reference text goes into the text nodes of
 * each field, so that the API text does not change the height. The elements, the styles, the photos and the bars
 * of the app stay.
 */
export async function copyFields(page: Page, ref: Field[]) {
  const app = await maskedFields(page);
  expect(app.map((f) => f.name)).toEqual(ref.map((f) => f.name));
  await page.locator(masks).evaluateAll((list, fields) => {
    for (const [i, e] of list.entries()) {
      if (/photo|bar/.test(fields[i].name)) continue;
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walk.nextNode()) if (walk.currentNode.textContent?.trim()) nodes.push(walk.currentNode as Text);
      const texts = fields[i].texts;
      for (const [j, n] of nodes.entries()) n.data = j < nodes.length - 1 ? (texts[j] ?? "") : texts.slice(j).join("");
    }
  }, ref);
}
