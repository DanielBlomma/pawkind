import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { CampaignPage } from "../../components/CampaignPage";
import type { DetailView } from "../../lib/publicCampaign";
import { apiView } from "../api-pages/apiView";
import { renderIn } from "../helpers/renderIn";
import { messages } from "../new-campaign/helpers";

afterEach(cleanup);
const withText = (original_locale: "en" | "ms" | null, translated: boolean): DetailView => ({
  ...apiView,
  campaign: { ...apiView.campaign, original_locale, translated },
});
const note = () => document.querySelector(".campaign-translation");

test("ms page of a translated en campaign: the note and a link to the original in English", () => {
  renderIn("ms", <CampaignPage view={withText("en", true)} />);
  const t = messages.ms.Campaign;
  expect(note()?.textContent).toBe(`${t.translated.replace("{language}", "English")} ${t.showOriginal.replace("{language}", "English")}`);
  const link = screen.getByRole("link", { name: "Baca teks asal dalam English" });
  expect([link.getAttribute("href"), link.getAttribute("hreflang")]).toEqual(["/en/campaigns/api-only", "en"]);
});

test("en page of a translated ms campaign links to the Malay page", () => {
  renderIn("en", <CampaignPage view={withText("ms", true)} />);
  expect(note()?.textContent).toBe("Translated automatically from Bahasa Melayu. Read the original text in Bahasa Melayu");
  expect(screen.getByRole("link", { name: "Read the original text in Bahasa Melayu" }).getAttribute("href")).toBe("/ms/campaigns/api-only");
});
