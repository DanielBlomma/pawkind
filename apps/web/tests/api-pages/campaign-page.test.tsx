import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn, text } from "../helpers/renderIn";
import { apiView } from "./apiView";

// The server functions of next-intl need the Next.js request scope, which a unit test does not have.
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));
const fetchCampaign = vi.fn();
vi.mock("../../lib/campaignApi", () => ({ fetchCampaign: (...args: unknown[]) => fetchCampaign(...args) }));
afterEach(cleanup);

const { default: Campaign } = await import("../../app/[locale]/campaigns/[id]/page");
const renderPage = async (locale: "en" | "ms", id: string) =>
  renderIn(locale, (await Campaign({ params: Promise.resolve({ locale, id }) })) as ReactElement);

test("the campaign page shows the campaign of the API, not the fixture", async () => {
  fetchCampaign.mockResolvedValue(apiView);
  await renderPage("en", "api-only");
  expect(fetchCampaign).toHaveBeenCalledWith("api-only");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("API only campaign");
  for (const shown of ["API story", "API verification", "API update", "RM 111 raised of RM 777 (14%)"])
    expect(screen.getAllByText((_, element) => element?.tagName === "P" && text(element) === shown)).toHaveLength(1);
});

test.each([
  ["en", "Sorry, we cannot show this campaign now", "Try again"],
  ["ms", "Maaf, kami tidak dapat menunjukkan kempen ini sekarang", "Cuba lagi"],
] as const)("in %s, the campaign page shows the load error when the API fails", async (locale, title, link) => {
  fetchCampaign.mockResolvedValue(null);
  await renderPage(locale, "milo-vaccines");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(title);
  expect(screen.getByRole("link", { name: link }).getAttribute("href")).toBe(`/${locale}/campaigns/milo-vaccines`);
});
