import { expect } from "@playwright/test";

import { expectNoAccountOrCard } from "./account";
import { amountStep, review } from "./data";
import { test } from "./fixture";
import { add } from "./gaps";

// B-154 T2: the K4 checks of the amount step and the review step must fail on each of these account or card asks.
const cvv = '<div role="textbox" contenteditable="true" aria-label="CVV"></div>';
const cases = [
  { name: "a Log in link on the amount step (control)", url: amountStep("en"), html: '<a href="/en/shelters/login">Log in</a>' },
  { name: "a Sign-in link on the amount step", url: amountStep("en"), html: '<a href="/en/shelters/login">Sign-in</a>' },
  { name: "a Sign-in link on the review step", url: review("en", "?amount=25"), html: '<a href="/en/shelters/login">Sign-in</a>' },
  { name: "a CVV field on the amount step", url: amountStep("ms"), html: cvv },
  { name: "a CVV field on the review step", url: review("en", "?amount=25"), html: cvv },
];

for (const item of cases) {
  test(`K4 fails on ${item.name}`, async ({ page }) => {
    await page.goto(item.url);
    await add(page, item.html);
    await expect(expectNoAccountOrCard(page)).rejects.toThrow();
  });
}
