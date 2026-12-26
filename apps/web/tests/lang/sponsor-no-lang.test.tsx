import { expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { resetEachTest } from "../sponsorship/router";
import { cardsOf } from "./sponsorCards";
import { sponsorViews } from "./sponsorViews";

vi.mock("next/navigation", async (importOriginal) => (await import("../sponsorship/router")).mockNavigation(importOriginal));
const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");
resetEachTest();

// The names show that the card has the text of the page language. This is old behavior: it also passes without the lang.
test.each([
  { page: "ms", kind: "demo", name: "Vaksin untuk Milo" },
  { page: "ms", kind: "translated", name: "Kempen API sahaja" },
  { page: "en", kind: "demo", name: "Vaccines for Milo" },
  { page: "en", kind: "translated", name: "API only campaign" },
] as const)("on /$page/sponsors, a $kind campaign has no lang in the two lists", ({ page, name }) => {
  renderIn(page, <SponsorDiscoveryPage initial={sponsorViews(page === "ms" ? "en" : "ms")} />);
  const { full, recommended } = cardsOf(page, name);
  expect(full.outerHTML).not.toContain("lang=");
  expect(recommended.outerHTML).not.toContain("lang=");
});
