import { expect, type Page } from "@playwright/test";

import type { State, Texts } from "./state";

const path = "/moderation/demo";

const item = (page: Page, name: string) =>
  page.locator("li.moderation-item").filter({ has: page.getByRole("heading", { level: 3, name, exact: true }) });

/** The first decisions of the demo queue. After each one, the status and the count of items show. */
async function decide(page: Page, t: Texts, count: number) {
  const [m, d] = [t.Moderation, t.ModerationDemo];
  const steps = [
    { name: d.newShelter, button: m.approve, done: m.done.shelter.approve },
    { name: d.review.name, button: m.reject, done: m.done.campaign.reject },
    { name: d.reported.name, button: m.approve, done: m.done.campaign.approve },
  ];
  for (const [index, step] of steps.slice(0, count).entries()) {
    const decision = item(page, step.name);
    if (step.button === m.reject) await decision.getByLabel(m.reasonLabel).fill("No vet quote.");
    await decision.getByRole("button", { name: step.button }).click();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(step.done.replace("<n>{name}</n>", step.name));
    await expect(page.locator("li.moderation-item")).toHaveCount(2 - index);
  }
}

/** The demo queue: a reject with no reason, and the queue after each decision. */
export const moderationStates: State[] = [
  {
    name: "a reject with no reason",
    path,
    act: async (page, t) => {
      await item(page, t.ModerationDemo.newShelter).getByRole("button", { name: t.Moderation.reject }).click();
      await expect(page.getByRole("alert").filter({ hasText: t.Moderation.reasonEmpty })).toBeVisible();
    },
  },
  { name: "the queue after the approve of the new shelter", path, act: (page, t) => decide(page, t, 1) },
  { name: "the queue after the reject of the campaign in review", path, act: (page, t) => decide(page, t, 2) },
  { name: "the queue after the last decision", path, act: (page, t) => decide(page, t, 3) },
];
