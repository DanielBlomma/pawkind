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
            <th scope="col">{t("donationAmount")}</th>
          </tr>
        </thead>
        <tbody>
          {data.donations.length === 0 ? (
            <tr>
              <td colSpan={2}>{t("noDonations")}</td>
            </tr>
          ) : (
            data.donations.map((donation, index) => (
              <tr key={index}>
                <td>
                  {formatDate(day(donation.created_at), locale)}
                  {/* The mark of each row as text, under the date, so the table fits at 320 CSS px (#2127). */}
                  <span className="shelter-donation-type">{t(donation.demo ? "demoLabel" : "simulatedLabel")}</span>
                </td>
                <td>{formatMoney(donation.amount, locale)}</td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t("raised")}</th>
            <td>{formatMoney(data.raised, locale)}</td>
          </tr>
        </tfoot>
      </table>
      <p>{t("raisedHint")}</p>
    </>
  );
}
