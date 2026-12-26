import { test } from "../../b194/member";
import { donateSteps, expectNotFound } from "../notFound";
import { cases, picture } from "../proof";

// B-194 criterion 4 at each width: the base before B-194 gives 404 here too, so this test passes there.
test.use({ document404: true });
for (const { viewport, locale } of cases) {
  for (const status of ["draft", "in review", "rejected"] as const) {
    test(`${viewport.width} /${locale}: donate, review and receipt of a campaign that is ${status} give 404`, async ({ page, member }) => {
      await page.setViewportSize(viewport);
      await expectNotFound(page, locale, member.notPublic[status], [...donateSteps].reverse());
      await picture(page, status === "draft" ? "k4" : `k4-${status.replace(" ", "-")}`, locale);
    });
  }
}
