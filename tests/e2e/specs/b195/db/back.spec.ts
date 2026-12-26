import { texts } from "../../b19/login";
import { test } from "../../b194/member";
import { choose, expectChoice, toReview } from "../choice";
import { amount, expectParts, milo } from "../steps";

// B-195: each way back from the review keeps the member campaign, the demo campaign and the amount.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: Change, the Back link and the browser Back button keep the choice`, async ({ page, member }) => {
    const { id, title } = locale === "ms" ? member.translated : member.campaign;
    const t = texts[locale].Sponsors;
    const chosen = [title, milo[locale]];
    const names = [`${title} – ${member.shelter}`, `${milo[locale]} – Paws Haven KL`];
    await page.goto(`/${locale}/sponsors`);
    await choose(page, locale, chosen, String(amount));
    await toReview(page, locale);
    await expectParts(page, locale, t.reviewTitle, names, id);

    const link = (name: string) => () => page.getByRole("main").getByRole("link", { name, exact: true }).click();
    for (const back of [link(t.change), link(t.back), () => page.goBack()]) {
      await back();
      await expectChoice(page, locale, chosen, String(amount));
      await toReview(page, locale);
      await expectParts(page, locale, t.reviewTitle, names, id);
    }
  });
}
