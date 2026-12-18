import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Link } from "../i18n/navigation";

/** The receipt page when the browser tab has no receipt with the reference of the URL. */
export function ReceiptNotFound({ campaignId, discoverLink }: { campaignId: string; discoverLink: ReactNode }) {
  const t = useTranslations("Donate");
  return (
    <>
      <h1>{t("receiptNotFoundTitle")}</h1>
      <p>{t("receiptNotFoundText")}</p>
      <p>
        <Link href={`/campaigns/${campaignId}`} className="pk-link campaign-text-link">
          {t("backToCampaign")}
        </Link>
      </p>
      {discoverLink}
    </>
  );
}
