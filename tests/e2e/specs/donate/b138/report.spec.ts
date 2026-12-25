import { expect } from "@playwright/test";

import { scanStates } from "../../axeStates/run";
import { dropCampaign, makeCampaign } from "../../b26/db/campaigns";
import { test } from "../../consoleErrors";

// B-138: a sent report goes to the review queue, so the test reports its own campaign in the project "donations".
let slug = "";
test.describe.configure({ mode: "serial" });
test.beforeAll(() => {
  slug = makeCampaign("published").slug;
});
test.afterAll(() => dropCampaign(slug));

scanStates([
  {
    name: "the report panel after the send",
    path: "/campaigns/milo-vaccines",
    act: async (page, t) => {
      await page.goto(page.url().replace("milo-vaccines", slug));
      await page.getByText(t.Report.open).click();
      await page.getByRole("radio", { name: t.Moderation.reasons.duplicate }).check();
      await page.getByRole("button", { name: t.Report.send }).click();
      await expect(page.getByText(t.Report.done)).toBeVisible();
    },
  },
]);
