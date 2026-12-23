import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import type { CampaignView } from "../lib/campaigns";
import { formatDate } from "../lib/date";
import { formatMoney } from "../lib/money";
import type { Receipt } from "../lib/receipts";

/** The rows of a simulated receipt. The reference is the id of the record in the API. */
export function ReceiptSummary({ receipt, view: { campaign, shelter } }: { receipt: Receipt; view: CampaignView }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const rows = [
    ["receiptReference", <span key="reference" className="donate-reference">{receipt.reference}</span>],
    ["reviewAmount", formatMoney(receipt.amount, locale)],
    ["reviewCampaign", campaign.name[locale]],
    ["reviewShelter", shelter.name],
    ["receiptDate", <time key="date" dateTime={receipt.date}>{formatDate(receipt.date, locale)}</time>],
    ["receiptPayment", t("simulatedLabel")],
  ] as const;
  return (
    <dl className="pk-card donate-summary">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{t(term)}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
