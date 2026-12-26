import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";

// The server functions of next-intl need the Next.js request scope, which a unit test does not have.
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));
const fetchCampaign = vi.fn();
vi.mock("../../lib/campaignApi", () => ({ fetchCampaign: (...args: unknown[]) => fetchCampaign(...args) }));
afterEach(cleanup);

const { default: Campaign } = await import("../../app/[locale]/campaigns/[id]/page");
const renderPage = async (locale: "en" | "ms", id: string) =>
  renderIn(locale, (await Campaign({ params: Promise.resolve({ locale, id }) })) as ReactElement);

// "not-found": the API failed for the proxy, then gave 404 to the page. notFound() in the render gives bad HTML (#2246).
test.each([
  ["en", null, "Sorry, we cannot show this campaign now", "Try again"],
  ["ms", null, "Maaf, kami tidak dapat menunjukkan kempen ini sekarang", "Cuba lagi"],
  ["en", "not-found", "Sorry, we cannot show this campaign now", "Try again"],
  ["ms", "not-found", "Maaf, kami tidak dapat menunjukkan kempen ini sekarang", "Cuba lagi"],
] as const)("in %s, the API result %s gives the load error", async (locale, result, title, link) => {
  fetchCampaign.mockResolvedValue(result);
  await renderPage(locale, "milo-vaccines");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(title);
  // The empty href is the address of the page itself. Testing Library gives it no link role, but a browser does.
  expect(screen.getByText(link).getAttribute("href")).toBe("");
});
