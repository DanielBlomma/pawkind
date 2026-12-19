import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { CampaignUpdates } from "../../components/CampaignUpdates";
import { shownUpdates } from "../../lib/updateList";
import { renderIn } from "../new-campaign/helpers";

afterEach(cleanup);

// B-32: the API gives the language of an update that the shelter wrote in one language (WCAG 3.1.2).
const updates = [
  { date: "2026-12-20", text: { en: "Bella sihat.", ms: "Bella sihat." }, locale: "ms" as const },
  { date: "2026-12-20", text: { en: "Bella walks.", ms: "Bella walks." }, locale: "en" as const },
  { date: "2026-12-10", text: { en: "Seed text.", ms: "Teks benih." }, locale: null },
];

test.each([
  ["en", ["ms", null, null]],
  ["ms", [null, "en", null]],
] as const)("on the %s page, only a text in the other language has a lang attribute", (locale, langs) => {
  renderIn(locale, <CampaignUpdates campaignId="bella-leg-surgery" fixture={shownUpdates(updates, locale)} />);
  const texts = screen.getAllByRole("listitem").map((item) => item.querySelector("p"));
  expect(texts.map((text) => text?.getAttribute("lang"))).toEqual(langs);
  expect(texts[2]?.textContent).toBe(updates[2].text[locale]);
});
