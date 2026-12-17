import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatDate } from "../lib/date";
import type { Campaign } from "../lib/campaigns";
import { formatMoney } from "../lib/money";

/**
 * Screen 7: the recorded demo donations of a campaign and the raised amount as text (decision #2330).
 * The raised amount is the sum of the list. The shelter sees it but cannot type or change it.
 */
export function DemoDonations({ campaign }: { campaign: Campaign }) {
  const { donations } = campaign;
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
          {donations.length === 0 ? (
            <tr>
              <td colSpan={2}>{t("noDonations")}</td>
            </tr>
          ) : (
            donations.map((donation, index) => (
              <tr key={index}>
                <td>{formatDate(donation.date, locale)}</td>
                <td>{formatMoney(donation.amount, locale)}</td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t("raised")}</th>
            <td>{formatMoney(campaign.raised, locale)}</td>
          </tr>
        </tfoot>
      </table>
      <p>{t("raisedHint")}</p>
    </>
  );
}
