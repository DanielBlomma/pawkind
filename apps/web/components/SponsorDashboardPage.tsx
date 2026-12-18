"use client";

import { useTranslations } from "next-intl";

import type { PublicView } from "../lib/publicCampaign";
import { sponsoredCampaigns } from "../lib/sponsorDashboard";
import { useStoredSponsorships } from "../lib/useStoredSponsorships";
import { CampaignListError } from "./CampaignListError";
import { SimulationNotice } from "./SimulationNotice";
import { SponsoredCampaignCard } from "./SponsoredCampaignCard";
import { SponsorLink } from "./SponsorLink";
import { useCampaignList } from "./useCampaignList";

/** Screen 8: each sponsored campaign of the tab with the amount and the public progress of the API (or the API error). */
export function SponsorDashboardPage({ initial }: { initial: PublicView[] | null }) {
  const t = useTranslations("Sponsors");
  const stored = useStoredSponsorships();
  const { list, retry } = useCampaignList(initial);
  // The page shows nothing until the browser reads the storage.
  if (stored === undefined) return null;
  if (!list) {
    return (
      <>
        <h1>{t("dashboardTitle")}</h1>
        <CampaignListError onRetry={retry} />
      </>
    );
  }
  const sponsored = sponsoredCampaigns(stored, list);

  if (sponsored.length === 0) {
    return (
      <>
        <h1>{t("dashboardTitle")}</h1>
        <p>{t("dashboardEmpty")}</p>
        <SponsorLink href="/sponsors">{t("findCampaigns")}</SponsorLink>
      </>
    );
  }

  return (
    <>
      <h1>{t("dashboardTitle")}</h1>
      <SimulationNotice flow="Sponsors" />
      <p>{t("dashboardIntro")}</p>
      <p id="sponsor-illustrative" className="demo-label">
        {t("illustrativeLabel")}
      </p>
      <ul className="browse-list sponsor-list" aria-describedby="sponsor-illustrative">
        {sponsored.map((item) => (
          <SponsoredCampaignCard key={item.view.campaign.id} sponsored={item} />
        ))}
      </ul>
      <SponsorLink href="/sponsors">{t("newSponsorship")}</SponsorLink>
    </>
  );
}
