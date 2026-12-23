"use client";

import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatDate } from "../lib/date";
import { findSponsorship } from "../lib/sponsorship";
import { useStoredSponsorships } from "../lib/useStoredSponsorships";
import { SimulationNotice } from "./SimulationNotice";
import { SponsorLink } from "./SponsorLink";
import { SponsorshipParts } from "./SponsorshipParts";

/** Screen 8: the simulated confirmation of one sponsorship, with the part for each campaign. */
export function SponsorConfirmationPage({ reference }: { reference: string }) {
  const t = useTranslations("Sponsors");
  const locale = useLocale() as Locale;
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
      <dl className="pk-card donate-summary">
        <div>
          <dt>{t("reference")}</dt>
          <dd>{sponsorship.reference}</dd>
        </div>
        <div>
          <dt>{t("date")}</dt>
          <dd>
            <time dateTime={sponsorship.date}>{formatDate(sponsorship.date, locale)}</time>
          </dd>
        </div>
        <div>
          <dt>{t("payment")}</dt>
          <dd>{t("simulatedLabel")}</dd>
        </div>
      </dl>
      <SponsorshipParts parts={sponsorship.parts} amount={sponsorship.amount} />
      <SponsorLink href="/sponsors/dashboard">{t("openDashboard")}</SponsorLink>
      {sponsorMore}
    </>
  );
}
