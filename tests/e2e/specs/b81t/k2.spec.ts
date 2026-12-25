import { expect } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { locales, texts } from "../b19/login";
import { approvedShelter } from "../b22/steps";
import { draftJob } from "../b28/db";
import { takePictures } from "../proofSteps";
import { test } from "../consoleErrors";

/**
 * B-81 criterion 2 (tester), with the API image and the web app (b81t.config.ts): a new campaign of an approved
 * shelter shows "Template draft" or "AI draft" less than 10 s after Continue in step 2, not at the 30 s deadline.
 */
const limitMs = 10_000;

for (const locale of locales) {
  test(`${locale}: the draft label shows in less than 10 s with the worker of the API image`, async ({ page }) => {
    test.setTimeout(90_000);
    const t = texts[locale];
    const main = page.getByRole("main");
    await approvedShelter(page, locale);
    await main.getByRole("link", { name: t.NewCampaign.title }).click();
    await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
    await main.getByRole("button", { name: t.NewCampaign.continue }).click();
    await fillFacts(page, locale);
    const start = Date.now();
    await main.getByRole("button", { name: t.NewCampaign.continue }).click();
    await expect(page).toHaveURL(/\/shelters\/drafts\//, { timeout: limitMs });
    const done = new RegExp(`^(${t.AiDraft.template.title}|${t.AiDraft.ai.title})`);
    await expect(main.getByRole("status").filter({ hasText: done })).toBeVisible({ timeout: limitMs });
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(limitMs);
    const [job] = draftJob(new URL(page.url()).pathname.split("/").at(-1) as string);
    test.info().annotations.push({ type: "label ms, job", description: `${elapsed} ${JSON.stringify(job)}` });
    expect(job?.[0]).toBe("succeeded");
    await takePictures(page, locale === "en" ? "k2" : "k2-ms");
  });
}
