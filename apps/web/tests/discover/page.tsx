import type { ReactElement } from "react";
import { vi } from "vitest";

import { renderIn } from "../helpers/renderIn";

/** The Discover page with a mock API. Each test sets the list and the featured campaign of the API. */
export const api = { list: vi.fn(), campaign: vi.fn() };

vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));
vi.mock("../../lib/campaignApi", () => ({
  fetchCampaigns: (...args: unknown[]) => api.list(...args),
  fetchCampaign: (...args: unknown[]) => api.campaign(...args),
}));

export async function renderDiscover(locale: "en" | "ms") {
  const { default: LocalePage } = await import("../../app/[locale]/page");
  return renderIn(locale, (await LocalePage({ params: Promise.resolve({ locale }) })) as ReactElement);
}
