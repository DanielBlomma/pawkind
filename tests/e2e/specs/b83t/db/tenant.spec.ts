import { expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

import { photo } from "../../b12t";
import { queueItem } from "../../b26/moderator";
import { consoleErrors, test } from "../../consoleErrors";
import { pdfBytes } from "../../pdfFile";
import { cannotRead } from "../access";
import { pictures } from "../picture";
import { moderator, queueFiles, showsOnly } from "../queue";
import { sendToReview } from "../steps";

/** B-83 criterion 3: two shelters, each with its own file. The queue and the API keep the tenant scope. */
for (const [k, locale] of [["k3", "en"], ["k3-ms", "ms"]] as const) {
  test(`${k}: each campaign shows only its own file, and the other shelter cannot read it`, async ({ page, browser }) => {
    const end = randomUUID().slice(0, 8);
    const a = { name: "A vet bill.pdf", mimeType: "application/pdf", buffer: pdfBytes() };
    const idA = await sendToReview(page, locale, a, `Kiki A ${end}`);
    const other = await (await browser.newContext()).newPage();
    const otherErrors = consoleErrors(other);
    await other.goto(`/${locale}`);
    const b = { ...(await photo(other)), name: "B x-ray.png" };
    const idB = await sendToReview(other, locale, b, `Kiki B ${end}`);

    const mod = await moderator(browser, locale);
    await showsOnly(queueItem(mod.page, `Kiki A ${end}`), locale, a);
    await showsOnly(queueItem(mod.page, `Kiki B ${end}`), locale, b);
    expect(await queueFiles(mod.cookie, idA)).toEqual([[a.name, a.mimeType]]);
    expect(await queueFiles(mod.cookie, idB)).toEqual([[b.name, b.mimeType]]);
    await pictures(mod.page, queueItem(mod.page, `Kiki A ${end}`), k);
    await pictures(mod.page, queueItem(mod.page, `Kiki B ${end}`), `${k}-b`);

    await cannotRead(page, idA, other, idB);
    expect([...mod.errors(), ...otherErrors()]).toEqual([]);
  });
}
