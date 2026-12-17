"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import { formatDate } from "../lib/date";
import { findSponsorship, readStoredSponsorships } from "../lib/sponsorship";
import { SimulationNotice } from "./SimulationNotice";
import { SponsorshipParts } from "./SponsorshipParts";

// Only this tab writes the sponsorships, and it writes them before it opens this page. So the page does not subscribe to changes.
const subscribe = () => () => {};
// The server has no sponsorships. Until the browser reads the storage, the page shows nothing.
const notRead = () => undefined;

/** Screen 8: the simulated confirmation of one sponsorship, with the part of the amount for each campaign. */
export function SponsorConfirmationPage({ reference }: { reference: string }) {
  const t = useTranslations("Sponsors");
  const locale = useLocale() as Locale;
  const stored = useSyncExternalStore(subscribe, readStoredSponsorships, notRead);
  if (stored === undefined) return null;
  const sponsorship = findSponsorship(stored, reference);

  const sponsorMore = (
    <p>
      <Link href="/sponsors" className="pk-link campaign-text-link">
        {t("newSponsorship")}
      </Link>
    </p>
  );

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
      <dl className="donate-summary">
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
      {sponsorMore}
    </>
  );
}
