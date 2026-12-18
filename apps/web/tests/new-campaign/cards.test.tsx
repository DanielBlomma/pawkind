import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { NewCampaignCards } from "../../components/NewCampaignCards";
import { newCampaignsKey, saveNewCampaign } from "../../lib/newCampaignStore";
import { messages, photoUrl, renderIn } from "./helpers";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

test.each(["en", "ms"] as const)("in %s, the dashboard shows a new campaign with the status Draft as text", (locale) => {
  const t = messages[locale];
  saveNewCampaign({ animalName: "Bobby", species: "dog", age: "", careNeed: "Food", target: 50, evidenceName: "a.pdf", photo: photoUrl }, newCampaignsKey);
  renderIn(locale, <ul>{<NewCampaignCards />}</ul>);
  const card = screen.getByRole("listitem");
  expect(within(card).getByRole("heading", { level: 3 }).textContent).toBe(t.NewCampaign.campaignName.replace("{animal}", "Bobby"));
  expect(within(card).getByText(t.Shelter.status.draft)).toBeTruthy();
  expect(card.querySelector("img")?.getAttribute("src")).toBe(photoUrl);
});
