import { locales, texts } from "../b19/login";
import { downPort } from "../b20t/down";
import { expectSeen } from "../b158t/seen";
import { main } from "../b195t/list";
import { startGate } from "../donate/b21t/gate";
import { reloadDown } from "./downSteps";
import { expectLang, expectNoLang, milo, namesOn } from "./names";
import { test } from "./test";

// B-211: the API stops after the sponsorship. Try again reads the list in the browser.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const locale of locales) {
  test(`/${locale}: the dashboard shows its error state when the API does not answer`, async ({ page, member, malay }) => {
    await reloadDown(page, locale, [namesOn(locale, member, malay).other]);
    await expectSeen(main(page).getByRole("button", { name: texts[locale].Browse.tryAgain }));
  });

  test(`/${locale}: after Try again, only the name in the other language has a lang`, async ({ page, member, malay }) => {
    const { other, lang } = namesOn(locale, member, malay);
    await reloadDown(page, locale, [other, milo[locale]]);
    const gate = await startGate();
    try {
      await main(page).getByRole("button", { name: texts[locale].Browse.tryAgain }).click();
      const names = main(page).getByRole("heading", { level: 2 });
      await expectLang(names, other, lang);
      await expectNoLang(names, milo[locale], locale);
    } finally {
      await gate.stop();
    }
  });
}
