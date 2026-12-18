import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatDate } from "../lib/date";
import { formatMoney } from "../lib/money";
import type { ShelterDonations } from "../lib/shelterApi";

/** The UTC day (YYYY-MM-DD) of an API time, for formatDate. */
const day = (time: string) => new Date(time).toISOString().slice(0, 10);

/**
 * Screen 7: the recorded donations of a campaign from the API, newest first, and the raised amount as text.
 * The raised amount is the same as on the public campaign page. The shelter sees it but cannot type or change it.
 */
export function Donations({ data }: { data: ShelterDonations }) {
  const t = useTranslations("Shelter");
  const locale = useLocale() as Locale;
  return (
    <>
      <table className="shelter-donations">
        <caption>{t("donationsTitle")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("donationDate")}</th>
            <th scope="col">{t("donationType")}</th>
            <th scope="col">{t("donationAmount")}</th>
          </tr>
        </thead>
        <tbody>
          {data.donations.length === 0 ? (
            <tr>
              <td colSpan={3}>{t("noDonations")}</td>
            </tr>
          ) : (
            data.donations.map((donation, index) => (
              <tr key={index}>
                <td>{formatDate(day(donation.created_at), locale)}</td>
                {/* The mark of each row as text (#2127). */}
                <td>{t(donation.demo ? "demoLabel" : "simulatedLabel")}</td>
                <td>{formatMoney(donation.amount, locale)}</td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>
              {t("raised")}
            </th>
            <td>{formatMoney(data.raised, locale)}</td>
          </tr>
        </tfoot>
      </table>
      <p>{t("raisedHint")}</p>
    </>
  );
}
