import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("../../lib/decide", () => ({ decide: vi.fn() }));

import { CampaignPage } from "../../components/CampaignPage";
import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import type { DetailView } from "../../lib/publicCampaign";
import { apiView } from "../api-pages/apiView";
import { renderIn } from "../helpers/renderIn";
import { item } from "../moderation/helpers";
import { kiki, queueOf } from "../moderation/translated";

afterEach(cleanup);
const view = (translated: boolean): DetailView => ({
  ...apiView,
  campaign: { ...apiView.campaign, original_locale: "en", translated },
});
const langs = () => ["API only campaign", "API purpose", "API story"].map((text) => screen.getByText(text).getAttribute("lang"));

test("the ms page gives lang en to the original en text after a failed translation", () => {
  renderIn("ms", <CampaignPage view={{ ...view(false), campaign: { ...view(false).campaign, ...enOnly } }} />);
  expect(langs()).toEqual(["en", "en", "en"]);
});

test("a translated text and a text in the page language get no lang of their own", () => {
  renderIn("en", <CampaignPage view={view(false)} />);
  expect(langs()).toEqual([null, null, null]);
});

test("a ready translation shows the purpose and the story once, in the comparison", () => {
  renderIn("en", <ReviewQueue initial={queueOf(kiki({ state: "ready", error: null }))} />);
  expect(within(item("Help Kiki")).getAllByText("Kiki is a cat.")).toHaveLength(1);
  expect(within(item("Help Kiki")).getAllByText("A leg operation")).toHaveLength(1);
});

const enOnly = {
  name: { en: "API only campaign", ms: "API only campaign" },
  purpose: { en: "API purpose", ms: "API purpose" },
  story: { en: "API story", ms: "API story" },
};
