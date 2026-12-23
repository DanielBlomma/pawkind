import type { ReactElement } from "react";
import { vi } from "vitest";

import { renderIn } from "../helpers/renderIn";

/** The Discover page with a mock API. Each test sets the campaign list; the shelter list is empty by default. */
export const api = { list: vi.fn(), shelters: vi.fn(async (): Promise<unknown> => []) };

vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));
vi.mock("../../lib/campaignApi", () => ({ fetchCampaigns: (...args: unknown[]) => api.list(...args) }));
vi.mock("../../lib/shelterList", () => ({ fetchShelters: () => api.shelters() }));

export async function renderDiscover(locale: "en" | "ms") {
  const { default: LocalePage } = await import("../../app/[locale]/page");
  return renderIn(locale, (await LocalePage({ params: Promise.resolve({ locale }) })) as ReactElement);
}
