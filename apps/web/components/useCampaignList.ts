import { useLocale } from "next-intl";
import { useState } from "react";

import type { Locale } from "../i18n/routing";
import { noFilters } from "../lib/campaigns";
import type { PublicView } from "../lib/publicCampaign";
import { searchCampaigns } from "../lib/searchCampaigns";

/**
 * The published campaigns of the API for the sponsor pages, with the same read as Discover (null when the API fails).
 * retry asks the API again, as the Try again button of Discover does.
 */
export function useCampaignList(initial: PublicView[] | null) {
  const locale = useLocale() as Locale;
  const [list, setList] = useState(initial);
  const retry = () => searchCampaigns(noFilters, locale).then(setList, () => setList(null));
  return { list, retry };
}
