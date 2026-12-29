import { expect } from "@playwright/test";

import { logInDonor } from "../../donate/b119/account";
import { expectNames, expectOnlyLangs, section } from "../lists";
import { addEnglish, reject } from "../reject";
import { donateTo, picture } from "../steps";
import { test } from "../test";

// B-212, a known limit: the API gives no language for a campaign that is not public, so its name has no lang.
for (const width of [1280, 390]) {
  test(`/ms at ${width}: a donation to a campaign that is rejected later keeps its row, and the other names keep their lang`, async ({ page, made, donor }) => {
    const [kept, rejected] = [made.english, await addEnglish(made)];
    const [keptName, rejectedName] = [kept.name.ms, rejected.name.ms];
    await page.setViewportSize({ width, height: 900 });
    await logInDonor(page, donor, "ms");
    await donateTo(page, "ms", [kept, rejected]);
    await page.goto("/ms/my-animals");
    await expectNames(page, "ms", "animals", [[keptName, "en"], [rejectedName, "en"]]);
    await expectNames(page, "ms", "donations", [[rejectedName, "en"], [keptName, "en"]]);

    await reject(made, rejected.id);
    expect((await page.reload())?.status()).toBe(200);
    await expectNames(page, "ms", "animals", [[keptName, "en"]]);
    await expectNames(page, "ms", "donations", [[rejectedName, null], [keptName, "en"]]);
    await expectOnlyLangs(page, [keptName, keptName]);
    await expect(section(page, "donations").getByRole("listitem")).toHaveCount(2);
    await picture(page, "rejected");
  });
}
