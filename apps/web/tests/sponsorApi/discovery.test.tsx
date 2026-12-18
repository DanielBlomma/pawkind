import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { campaignViews } from "../../lib/campaigns";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn, text } from "../helpers/renderIn";
import { apiList, miloProgress } from "./apiList";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), search: "" }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(router.search),
}));
vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("../browse/searchMock")).searchMock }));
const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");
afterEach(cleanup);

const card = (name: string) => screen.getByRole("checkbox", { name }).closest("li") as HTMLElement;

test.each([
  ["en", en, "RM 373", "Vaccines for Milo"],
  ["ms", ms, "RM 373", "Vaksin untuk Milo"],
] as const)("in %s, the cards show the raised and still-needed amounts of the API", (locale, m, needs, milo) => {
  router.search = "campaigns=milo-vaccines,lucky-rescue&amount=500";
  renderIn(locale, <SponsorDiscoveryPage initial={apiList} />);
  expect(text(card(milo))).toContain(miloProgress[locale]);
  expect(text(card(milo))).toContain(m.Sponsors.why.replace("{amount}", needs).split("{cause}")[1]);
  // Lucky is fully funded in the API, so it does not show, and the URL cannot select it.
  expect(screen.getAllByRole("checkbox")).toHaveLength(campaignViews.length - 2);
  expect(screen.getAllByRole("checkbox", { checked: true }).map((box) => box.getAttribute("value"))).toEqual(["milo-vaccines"]);
});
