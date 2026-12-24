import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { BrowseCard } from "../../components/BrowseCard";
import type { PublicView } from "../../lib/publicCampaign";
import { apiView } from "../api-pages/apiView";
import { renderIn } from "../helpers/renderIn";

afterEach(cleanup);
const card = (translated: boolean): PublicView => ({
  ...apiView,
  campaign: { ...apiView.campaign, original_locale: "en", translated },
});
const langs = () => ["API only campaign", "API purpose"].map((text) => screen.getByText(text).getAttribute("lang"));

test("on /ms, the card gives lang en to the name and the purpose of the en original after a failed translation", () => {
  const view = card(false);
  const enOnly = { name: { en: "API only campaign", ms: "API only campaign" }, purpose: { en: "API purpose", ms: "API purpose" } };
  renderIn("ms", <ul><BrowseCard view={{ ...view, campaign: { ...view.campaign, ...enOnly } }} locale="ms" /></ul>);
  expect(langs()).toEqual(["en", "en"]);
});

test("a card in the language of its text gets no lang of its own", () => {
  renderIn("en", <ul><BrowseCard view={card(false)} locale="en" /></ul>);
  expect(langs()).toEqual([null, null]);
});
