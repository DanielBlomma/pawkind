import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { DraftParts } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { CampaignPreview } from "./CampaignPreview";
import { useDashboard } from "../DashboardContext";

/** The message key of a status (Shelter.status and Shelter.statusHint). */
export type StatusKey = "inReview" | "waiting" | "published" | "rejected";

/** hint: the message key of the status hint, when it is not the status (the demo). */
type Props = { campaign: EditorCampaign; parts: DraftParts; status: StatusKey; hint?: string };

/**
 * A sent campaign: its preview with the status, for example "Waiting for review" until the demo moderator decides, or
 * "In review" for a campaign of the API (B-22). Only a draft can be edited.
 */
export function PublishedView({ campaign, parts, status, hint = status }: Props) {
  const t = useTranslations("DraftEditor");
  const shelter = useTranslations("Shelter");
  return (
    <>
      <h1>{t("previewTitle")}</h1>
      <StatusMessage tone="info" title={shelter(`status.${status}`)}>
        <p>{shelter(`statusHint.${hint}`)}</p>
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
