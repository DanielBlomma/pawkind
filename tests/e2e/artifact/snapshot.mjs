// Saves Daniel's artifact Discover (#2748) in docs/design/artifact (README there). Run from tests/e2e:
// ARTIFACT_URL="<link of #2748>" node artifact/snapshot.mjs
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";

import { clean } from "./clean.mjs";
import { saveFonts } from "./fonts.mjs";
import { findDiscover, readPhotos } from "./frame.mjs";
import { out } from "./out.mjs";

// Cloudflare refuses the user agent of headless Chromium.
const userAgent =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const browser = await chromium.launch();
const page = await browser.newPage({ userAgent });
await page.goto(process.env.ARTIFACT_URL, { waitUntil: "load", timeout: 60_000 });
const frame = await findDiscover(page);
writeFileSync(out("source/Main.dc.html"), await frame.evaluate(() => window.__dcFiles["Main.dc.html"]));
const photos = await frame.evaluate(readPhotos);
for (const p of photos) writeFileSync(out(`images/${p.name}`), Buffer.from(p.data, "base64"));
const fonts = await frame.evaluate(() =>
  [...document.querySelectorAll('link[href*="fonts.googleapis.com/css2"]')].map((l) => l.href),
);
const html = await frame.content();
await saveFonts(fonts, userAgent);
writeFileSync(out("discover.html"), await clean(browser, html, photos));
await browser.close();
