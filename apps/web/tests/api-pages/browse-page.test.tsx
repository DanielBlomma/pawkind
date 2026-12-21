import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { apiView } from "./apiView";

// The server functions of next-intl need the Next.js request scope, which a unit test does not have.
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));
const fetchCampaigns = vi.fn();
vi.mock("../../lib/campaignApi", () => ({
  fetchCampaigns: (...args: unknown[]) => fetchCampaigns(...args),
  fetchCampaign: async () => null,
}));
afterEach(cleanup);

const { default: LocalePage } = await import("../../app/[locale]/page");
const renderPage = async (locale: "en" | "ms") =>
  renderIn(locale, (await LocalePage({ params: Promise.resolve({ locale }) })) as ReactElement);

test("the browse page shows the campaigns of the API, not the fixture", async () => {
  fetchCampaigns.mockResolvedValue([apiView]);
  await renderPage("ms");
  expect(fetchCampaigns).toHaveBeenCalledWith({ query: "", species: "", location: "", cause: "" }, "ms", expect.any(Number));
  expect(document.querySelector(".browse-count")?.textContent).toBe("1 kempen dijumpai");
  expect(screen.getByRole("link", { name: "Kempen API sahaja" })).toBeDefined();
  expect(screen.queryByRole("link", { name: "Vaksin untuk Milo" })).toBeNull();
});

test("when the API fails, the browse page shows the load error", async () => {
  fetchCampaigns.mockResolvedValue(null);
  await renderPage("en");
  expect(document.querySelector(".browse-count")?.textContent).toBe("Sorry, we cannot show the campaigns now.");
});
