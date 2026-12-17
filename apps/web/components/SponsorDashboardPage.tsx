"use client";

import { useTranslations } from "next-intl";

import { sponsoredCampaigns } from "../lib/sponsorDashboard";
import { useStoredSponsorships } from "../lib/useStoredSponsorships";
import { SimulationNotice } from "./SimulationNotice";
import { SponsoredCampaignCard } from "./SponsoredCampaignCard";
import { SponsorLink } from "./SponsorLink";

/** Screen 8: the sponsor dashboard. It shows each sponsored campaign of the tab with the amount and the public progress. */
export function SponsorDashboardPage() {
  const t = useTranslations("Sponsors");
  const stored = useStoredSponsorships();
  // The page shows nothing until the browser reads the storage.
  if (stored === undefined) return null;
  const sponsored = sponsoredCampaigns(stored);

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
