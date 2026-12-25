import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { NewCampaignCards } from "../../components/NewCampaignCards";
import { addDemoCampaign } from "../../lib/demo/demoCampaigns";
import { messages, photoUrl, renderIn } from "./helpers";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

test.each(["en", "ms"] as const)("in %s, the dashboard shows a new campaign with the status Draft as text", async (locale) => {
  const t = messages[locale];
  await addDemoCampaign({ animalName: "Bobby", species: "dog", age: "", careNeed: "Food", target: 50, evidenceName: "a.pdf", photo: photoUrl }, locale);
  renderIn(locale, <ul>{<NewCampaignCards />}</ul>);
  const card = screen.getByRole("listitem");
  expect(within(card).getByRole("heading", { level: 3 }).textContent).toBe(t.NewCampaign.campaignName.replace("{animal}", "Bobby"));
  expect(within(card).getByText(t.Shelter.status.draft)).toBeTruthy();
  expect(card.querySelector("img")?.getAttribute("src")).toBe(photoUrl);
});
