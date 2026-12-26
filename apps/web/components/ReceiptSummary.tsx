import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import type { StepView } from "../lib/campaignStep";
import { formatDate } from "../lib/date";
import { formatMoney } from "../lib/money";
import type { Receipt } from "../lib/receipts";
import { originalLang } from "../lib/translationState";

/** The rows of a simulated receipt. The reference is the id of the record in the API. */
export function ReceiptSummary({ receipt, view: { campaign, shelter } }: { receipt: Receipt; view: StepView }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const rows = [
    ["receiptReference", <span key="reference" className="donate-reference">{receipt.reference}</span>],
    ["reviewAmount", formatMoney(receipt.amount, locale)],
    ["reviewCampaign", <span key="campaign" lang={originalLang(campaign, locale)}>{campaign.name[locale]}</span>],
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
