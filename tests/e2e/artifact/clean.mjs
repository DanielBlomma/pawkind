import { mark } from "./mark.mjs";

/**
 * A static copy of the rendered Discover: no scripts and no base (the base sends relative URLs to claude.ai),
 * local photos and fonts, and data-pk-mask on the API data fields. The map section (#map) stays since B-75.
 */
export async function clean(browser, html, photos) {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.setContent(html, { waitUntil: "domcontentloaded" });
  await page.evaluate(strip, photos);
  await page.evaluate(mark);
  const result = await page.evaluate(() => `<!DOCTYPE html>\n${document.documentElement.outerHTML}\n`);
  await page.close();
  return result;
}

function strip(photos) {
  const drop = 'script, base, link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]';
  for (const e of document.querySelectorAll(drop)) e.remove();
  document.documentElement.removeAttribute("style");
  const fonts = document.createElement("link");
  Object.assign(fonts, { rel: "stylesheet", href: "fonts/fonts.css" });
  document.head.prepend(fonts);
  for (const p of photos) {
    for (const img of document.querySelectorAll(`img[src="${p.src}"]`)) img.setAttribute("src", `images/${p.name}`);
  }
}
