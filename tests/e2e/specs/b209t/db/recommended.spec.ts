import { expect } from "@playwright/test";

import { shot } from "../../b139t/shots";
import { expectSeen } from "../../b158t/seen";
import { choose, section } from "../../b31t/page";
import { axeInEachTheme } from "../../b62/axe";
import { expectMarked, markedTexts } from "../marked";
import { test } from "../member";
import { fullCard, openSponsors, recommendedCard } from "../page";

// B-209 criterion 2: the same campaign in "Recommended for you" of the Malay page.
test("/ms/sponsors: the heading and the button of a recommendation have lang en on the English name", async ({ page, campaigns }) => {
  const { id, text: { ms: { name } } } = campaigns.en;
  await openSponsors(page, "ms");
  const card = recommendedCard(page, "ms", name);
  await expect(card).toHaveCount(0);
  await choose(page, "ms", "rescue", "300");
  await expect(card).toHaveCount(1);

  const heading = card.getByRole("heading", { level: 3 });
  await expectSeen(heading);
  await expect(heading).toHaveAttribute("lang", "en");
  const button = card.getByRole("button");
  await expect(fullCard(page, id).getByRole("checkbox")).not.toBeChecked();
  await shot(page, "k2", section(page, "ms"));

  await expect(button).toHaveAccessibleName(`Pilih ${name}`);
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expectSeen(button);
  const hidden = button.getByText(name, { exact: true });
  await expect(hidden).toHaveAttribute("lang", "en");
  // Only a screen reader gets the name: on the screen, the button has only its word.
  expect(await hidden.evaluate((element) => element.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
  await expectMarked(page, "ms", markedTexts("en", "ms", [campaigns.en], [campaigns.en]));
  await axeInEachTheme(page);
});
