import { vi } from "vitest";

import type { Locale } from "../../i18n/routing";
import { campaignViews, filterCampaigns, type CampaignFilters } from "../../lib/campaigns";
import type { PublicView } from "../../lib/publicCampaign";

/** The server action as a mock: the fixture views with the same search and filters as the API. */
export const searchMock = vi.fn(
  async (filters: CampaignFilters, locale: Locale): Promise<PublicView[] | null> =>
    filterCampaigns(campaignViews, filters, locale),
);
