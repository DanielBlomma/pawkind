import { randomBytes } from "node:crypto";

import { expect } from "@playwright/test";

import { apiFile } from "../../b156/api";
import { test } from "../../b156/db/member";
import { evidenceOf, expectSaved, makeDraft, toStep2 } from "../../b156/steps";
import { approvedShelter } from "../../b22/steps";
import { locales } from "../../b75/shelter";
import { consoleErrors } from "../../consoleErrors";
import { pdfBytes } from "../../pdfFile";
import { MB } from "../send";
import { shoot } from "../shoot";

const saved = { en: "The evidence file is saved.", ms: "Fail bukti disimpan." };

// B-226 criterion 3: random text in the PDF, so that a lost or a changed part of the file gives other bytes.
for (const locale of locales) {
  test(`${locale}: an evidence file of almost 5 MB is saved with the same bytes`, async ({ page, shelter }) => {
    const errors = consoleErrors(page);
    await approvedShelter(page, locale, shelter);
    const buffer = pdfBytes(randomBytes(2.5 * MB - 1000).toString("hex"));
    expect(buffer.length).toBeGreaterThan(5 * MB - 2000);
    expect(buffer.length).toBeLessThan(5 * MB);

    await toStep2(page, locale, { name: "vet.pdf", mimeType: "application/pdf", buffer });
    const id = await makeDraft(page, locale);
    await expectSaved(page, locale);
    await page.reload();
    await expectSaved(page, locale);
    await shoot(page, `k3-evidence-${locale}`, evidenceOf(page, locale).main.getByText(saved[locale], { exact: true }));

    const kept = await apiFile(page, id);
    expect([kept.status, kept.type]).toEqual([200, "application/pdf"]);
    expect(kept.bytes.equals(buffer)).toBe(true);
    expect(errors()).toEqual([]);
  });
}
