import { expect, type Browser } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { call } from "../b22t/api";
import { stored } from "../b22t/db";
import { queueItem } from "../b26/moderator";
import { fill } from "../b66/public";
import { verifiedSource } from "../b156/label";
import { moderator } from "../b83t/queue";

/**
 * The moderator sees the ready translation next to the original (#3242), cannot approve without a type of help, then
 * approves the campaign as medical help (#3244). The campaign has a stored evidence
 * file (B-156), so the API keeps the type, the verified need and its source.
 */
export async function approveReady(browser: Browser, locale: Loc, id: string, title: string, story: string) {
  const t = texts[locale];
  const other = locale === "en" ? "ms" : "en";
  const mod = await moderator(browser, locale);
  const item = queueItem(mod.page, title);
  const names = { language: t.Languages[other], original: t.Languages[locale] };
  await expect(item).toContainText(fill(t.Moderation.translation.ready, names));
  await expect(item.getByText(story)).toHaveAttribute("lang", other);
  const approve = item.getByRole("button", { name: t.Moderation.approve, exact: true });
  await approve.click();
  await expect(item).toContainText(t.Moderation.errors.cause);
  expect(stored(id).status).toBe("in_review");
  await item.getByLabel(t.Moderation.cause).selectOption("medical");
  await approve.click();
  await expect(mod.page.locator(".moderation-result")).toContainText(title);
  expect(mod.errors()).toEqual([]);
  const { body } = await call("", `/campaigns/${id}`);
  expect([body.cause, body.verified, body.verification]).toEqual(["medical", true, verifiedSource]);
}
