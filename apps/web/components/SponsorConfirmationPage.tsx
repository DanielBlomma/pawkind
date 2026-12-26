"use client";

import { useTranslations } from "next-intl";

import type { PublicView } from "../lib/publicCampaign";
import { findSponsorship } from "../lib/sponsorship";
import { useStoredSponsorships } from "../lib/useStoredSponsorships";
import { SimulationNotice } from "./SimulationNotice";
import { SponsorLink } from "./SponsorLink";
import { SponsorshipParts } from "./SponsorshipParts";
import { SponsorshipSummary } from "./SponsorshipSummary";

/** Screen 8: the simulated confirmation of one sponsorship, with the part for each campaign. The views give the names. */
export function SponsorConfirmationPage({ reference, views }: { reference: string; views?: PublicView[] }) {
  const t = useTranslations("Sponsors");
  const stored = useStoredSponsorships();
  // The page shows nothing until the browser reads the storage.
  if (stored === undefined) return null;
  const sponsorship = findSponsorship(stored, reference);

  const sponsorMore = <SponsorLink href="/sponsors">{t("newSponsorship")}</SponsorLink>;

  if (!sponsorship) {
    return (
      <>
        <h1>{t("notFoundTitle")}</h1>
        <p>{t("notFoundText")}</p>
        {sponsorMore}
      </>
    );
  }

  return (
    <>
      <h1>{t("confirmationTitle")}</h1>
      <SimulationNotice flow="Sponsors" />
      <p>{t("confirmationIntro")}</p>
      <SponsorshipSummary sponsorship={sponsorship} />
      <SponsorshipParts parts={sponsorship.parts} amount={sponsorship.amount} views={views} />
      <SponsorLink href="/sponsors/dashboard">{t("openDashboard")}</SponsorLink>
      {sponsorMore}
    </>
  );
}
