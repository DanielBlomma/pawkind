import { expectNoAccountOrCard } from "./account";
import { amountStep, review } from "./data";
import { test } from "./fixture";
import { expectGap } from "./gaps";

// B-154 T2: the K4 checks of the amount step and the review step must fail on each of these account or card asks.
const link = (name: string) => ({ html: `<a href="/en/shelters/login">${name}</a>`, error: /link/ });
const editable = (name: string) => ({ html: `<div role="textbox" contenteditable="true" aria-label="${name}"></div>`, error: /contenteditable|textbox/ });
const pages = { amount: amountStep("en"), amountMs: amountStep("ms"), review: review("en", "?amount=25") };
const cases = [
  { name: "a Log in link on the amount step (control)", url: pages.amount, ...link("Log in") },
  { name: "a Sign-in link on the amount step", url: pages.amount, ...link("Sign-in") },
  { name: "a Sign-in link on the review step", url: pages.review, ...link("Sign-in") },
  { name: "a Sign-in link with a no-break hyphen on the amount step", url: pages.amount, ...link("Sign‑in") },
  { name: "a Sign-in link with a no-break hyphen on the review step", url: pages.review, ...link("Sign‑in") },
  { name: "a CVV field on the amount step", url: pages.amountMs, ...editable("CVV") },
  { name: "a CVV field on the review step", url: pages.review, ...editable("CVV") },
  { name: "a security code field on the amount step", url: pages.amountMs, ...editable("Kod keselamatan") },
  { name: "a security code field on the review step", url: pages.review, ...editable("Security code") },
];

for (const item of cases) {
  test(`K4 fails on ${item.name}`, async ({ page }) => {
    await page.goto(item.url);
    await expectGap(page, expectNoAccountOrCard, item.html, item.error);
  });
}
