import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** The Report action of the campaign page (B-26): the summary, the form controls and the confirmation. */
export function reportForm(page: Page, locale: Loc = "en") {
  const t = texts[locale].Report;
  const box = page.getByRole("main").locator("details.campaign-report");
  return {
    box,
    summary: box.locator("summary"),
    reason: (name: string) => box.getByRole("radio", { name, exact: true }),
    note: box.getByLabel(t.noteLabel),
    send: box.getByRole("button", { name: t.send }),
    status: box.getByRole("status"),
  };
}

/** Opens the Report action and waits for the hydration: the controls are disabled until then (#2413). */
export async function openReport(page: Page, locale: Loc = "en") {
  const form = reportForm(page, locale);
  await form.summary.click();
  await expect(form.send).toBeEnabled();
  return form;
}
