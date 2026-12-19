"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { ReportForm } from "./ReportForm";
import { useReport } from "./useReport";

/**
 * B-26: the small Report action at the end of a published campaign page. It needs no login. A native details element
 * opens the form in place. A report goes to the review queue and does not change the page or the campaign.
 */
export function ReportCampaign({ campaignId }: { campaignId: string }) {
  const t = useTranslations("Report");
  const { done, ...form } = useReport(campaignId);
  const status = useRef<HTMLParagraphElement>(null);
  // The form with the focused button goes away, so the focus goes to the confirmation and not to the body.
  useEffect(() => {
    if (done) status.current?.focus();
  }, [done]);
  return (
    <details className="campaign-report">
      <summary>{t("open")}</summary>
      {/* Always in the details, so a screen reader says the confirmation after the send. */}
      <p ref={status} role="status" tabIndex={-1} className="campaign-report-done">
        {done ? t("done") : ""}
      </p>
      {done ? null : <ReportForm {...form} />}
    </details>
  );
}
