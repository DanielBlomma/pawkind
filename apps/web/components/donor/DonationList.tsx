import { useLocale, useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import { formatDate, malaysiaDate } from "../../lib/date";
import { formatMoney } from "../../lib/money";
import type { DonorDonation } from "../../lib/myAnimals";

/** The donation history of the donor, newest first: the labelled Malaysia date, the amount, the campaign and Simulated. */
export function DonationList({ donations }: { donations: DonorDonation[] }) {
  const t = useTranslations("Donor");
  const locale = useLocale() as Locale;
  return (
    <section aria-labelledby="donor-donations" className="donor-section">
      <h2 id="donor-donations">{t("donationsTitle")}</h2>
      <ul className="donor-list">
        {donations.map((donation) => (
          <li key={donation.reference} className="donor-item">
            <time dateTime={donation.created_at} className="campaign-update-date">
              {t("date", {
                date: formatDate(malaysiaDate(new Date(donation.created_at)), locale),
              })}
            </time>
            <p>
              {t.rich("donationRow", {
                amount: formatMoney(donation.amount, locale),
                campaign: () => (
                  <Link href={`/campaigns/${donation.campaign_id}`} className="pk-link">
                    {donation.campaign_name[locale]}
                  </Link>
                ),
              })}
            </p>
            <p className="demo-label">{t("simulated")}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
