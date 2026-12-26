import { expect } from "@playwright/test";

import { logInAs } from "../../axeStates/users";
import { test } from "../../b194/member";
import { donateSteps, expectNotFound } from "../notFound";
import { cases, picture } from "../proof";

// B-194 criterion 4 at each width: the base before B-194 gives 404 here too, so this test passes there.
test.use({ document404: true });
for (const { viewport, locale } of cases) {
  for (const status of ["draft", "in review", "rejected"] as const) {
    test(`${viewport.width} /${locale}: donate, review and receipt of a campaign that is ${status} give 404, also for its shelter`, async ({ page, member }) => {
      await page.setViewportSize(viewport);
      await expectNotFound(page, locale, member.notPublic[status], donateSteps);
      await logInAs(page.request, member.login, "shelter_member");
      await page.goto(`/${locale}/shelters`);
      await expect(page.getByRole("main")).toContainText(member.shelter);
      await expectNotFound(page, locale, member.notPublic[status], [...donateSteps].reverse());
      await picture(page, status === "draft" ? "k4" : `k4-${status.replace(" ", "-")}`, locale);
    });
  }
}
