"use client";

import { useTranslations } from "next-intl";

import { ReportForm } from "./ReportForm";
import { useReport } from "./useReport";

/**
 * B-26: the small Report action at the end of a published campaign page. It needs no login. A native details element
 * opens the form in place. A report goes to the review queue and does not change the page or the campaign.
 */
export function ReportCampaign({ campaignId }: { campaignId: string }) {
  const t = useTranslations("Report");
  const { done, ...form } = useReport(campaignId);
  return (
    <details className="campaign-report">
      <summary>{t("open")}</summary>
      {/* Always in the details, so a screen reader says the confirmation after the send. */}
      <p role="status" className="campaign-report-done">
        {done ? t("done") : ""}
      </p>
      {done ? null : <ReportForm {...form} />}
    </details>
  );
}
