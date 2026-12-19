import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { DraftParts } from "../../lib/draftParts";
import type { OwnCampaign } from "../../lib/ownCampaign";
import { ownStatusKey, type EditorCampaign } from "../../lib/ownCampaignMap";
import { CampaignPreview } from "./CampaignPreview";
import { useDashboard } from "../DashboardContext";

type Props = { campaign: EditorCampaign; parts: DraftParts; status?: OwnCampaign["status"] };

/**
 * A published demo campaign: a preview only, because donors do not see it in Discover (#2366). A campaign of the API
 * that is not a draft shows its status (B-22), for example "In review" until the moderator decides.
 */
export function PublishedView({ campaign, parts, status }: Props) {
  const t = useTranslations("DraftEditor");
  const shelter = useTranslations("Shelter");
  const key = status && ownStatusKey[status];
  return (
    <>
      <h1>{t("previewTitle")}</h1>
      <StatusMessage tone={key ? "info" : "success"} title={key ? shelter(`status.${key}`) : t("publishedTitle")}>
        <p>{key ? shelter(`statusHint.${key}`) : t("publishedText")}</p>
      </StatusMessage>
      <CampaignPreview campaign={campaign} parts={parts} />
      <p>
        <Link href={useDashboard().href} className="pk-link draft-link">
          {t("backToDashboard")}
        </Link>
      </p>
    </>
  );
}
