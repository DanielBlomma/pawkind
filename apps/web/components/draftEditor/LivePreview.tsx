import { useTranslations } from "next-intl";

import { useDashboard } from "../DashboardContext";
import { CampaignPreview, type PreviewProps } from "./CampaignPreview";

/** The preview next to the text fields. Only a shelter that waits for review reads that it can publish later (B-64). */
export function LivePreview(props: PreviewProps) {
  const t = useTranslations("DraftEditor");
  const waiting = useDashboard().review?.shelter_status === "waiting_for_review";
  return (
    <section aria-label={t("preview")}>
      <p className="demo-label">{t("preview")}</p>
      <p>{t(waiting ? "previewIntroWaiting" : "previewIntroOnly")}</p>
      <CampaignPreview {...props} />
    </section>
  );
}
