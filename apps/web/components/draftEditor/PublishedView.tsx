import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { DraftParts } from "../../lib/draftParts";
import type { NewCampaign } from "../../lib/newCampaignStore";
import { CampaignPreview } from "./CampaignPreview";

/** A published new campaign: a preview only, because donors do not see it in Discover (#2366). */
export function PublishedView({ campaign, parts }: { campaign: NewCampaign; parts: DraftParts }) {
  const t = useTranslations("DraftEditor");
  return (
    <>
      <h1>{t("previewTitle")}</h1>
      <StatusMessage tone="success" title={t("publishedTitle")}>
        <p>{t("publishedText")}</p>
      </StatusMessage>
      <CampaignPreview campaign={campaign} parts={parts} />
      <p>
        <Link href="/shelters" className="pk-link draft-link">
          {t("backToDashboard")}
        </Link>
      </p>
    </>
  );
}
