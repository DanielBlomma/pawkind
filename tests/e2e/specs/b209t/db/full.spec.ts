import { expect } from "@playwright/test";

import { shot } from "../../b139t/shots";
import { expectSeen } from "../../b158t/seen";
import { expectMarked, markedTexts } from "../marked";
import { test } from "../member";
import { fullCard, openSponsors, typeOfHelp } from "../page";

// B-209 criterion 1: a campaign of a member with only an English text, in the full list of the Malay page.
test("/ms/sponsors: the name and the purpose of an English text have lang en in the full list", async ({ page, campaigns }) => {
  const { id, text } = campaigns.en;
  await openSponsors(page, "ms");
  const card = fullCard(page, id);
  await expect(card).toHaveCount(1);
  for (const words of [text.ms.name, text.ms.purpose]) {
    const element = card.getByText(words, { exact: true });
    await expectSeen(element);
    await expect(element).toHaveAttribute("lang", "en");
  }
  await expect(page.getByRole("checkbox", { name: text.ms.name, exact: true })).toHaveValue(id);
  await expectMarked(page, "ms", markedTexts("en", "ms", [], [campaigns.en]));
  await typeOfHelp(page, "ms").selectOption("rescue");
  await shot(page, "k1", page.locator("fieldset").filter({ has: card }));
});
