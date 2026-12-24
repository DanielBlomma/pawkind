import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { CampaignPage } from "../../components/CampaignPage";
import type { DetailView } from "../../lib/publicCampaign";
import { apiView } from "../api-pages/apiView";
import { renderIn } from "../helpers/renderIn";

afterEach(cleanup);
const withText = (original_locale: "en" | "ms" | null, translated: boolean): DetailView => ({
  ...apiView,
  campaign: { ...apiView.campaign, original_locale, translated },
});
const note = () => document.querySelector(".campaign-translation");

test("a failed translation: the note says that the text is in the original language", () => {
  renderIn("ms", <CampaignPage view={withText("en", false)} />);
  expect(note()?.textContent).toBe("Teks ini dalam English, bahasa asalnya. Terjemahan automatik tidak tersedia.");
  expect(note()?.querySelector("a")).toBeNull();
});

test("no note in the original language and for a seed campaign", () => {
  renderIn("en", <CampaignPage view={withText("en", false)} />);
  expect(note()).toBeNull();
  cleanup();
  renderIn("ms", <CampaignPage view={withText(null, false)} />);
  expect(note()).toBeNull();
});
