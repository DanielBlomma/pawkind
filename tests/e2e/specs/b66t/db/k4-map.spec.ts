import { locales } from "../../b19/login";
import { pictures } from "../../b22t/picture";
import { expectSabahRow } from "../../b158t/sabahRow";
import { test } from "../../b66/restore";
import { sendWithoutStep } from "../send";
import { stubDraft, titleOf } from "../stub";

// plan-b158 criterion 4: the shelter of a sent B-66 campaign (place Sabah) is a row of the B-75 map with its place,
// and the map keeps the 4 dots of the seed shelters. The check runs before the fixture restores the shelter.
for (const locale of locales) {
  test(`${locale}: the shelter of a sent campaign is a Sabah row of the map, with no dot`, async ({ page }) => {
    test.setTimeout(120_000);
    const id = await stubDraft(page, locale, titleOf("Stubok", locale));
    await sendWithoutStep(page, locale, id, null);
    await expectSabahRow(page, locale, id);
    if (locale === "en") await pictures(page, "k4-map");
  });
}
