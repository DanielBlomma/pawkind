import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Link } from "../../i18n/navigation";
import type { DraftPart } from "../../lib/campaignDraft";
import type { DraftParts } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import type { Errors } from "../newCampaign/types";
import { DraftField } from "./DraftField";
import { useDashboard } from "../DashboardContext";
import { PhotoTips } from "./PhotoTips";

interface Props {
  campaign: EditorCampaign;
  draft: DraftPart[];
  parts: DraftParts;
  setParts: (parts: DraftParts) => void;
  errors: Errors;
  onPreview: () => void;
  disabled?: boolean;
}

export function EditView({ campaign, draft, parts, setParts, errors, onPreview, disabled }: Props) {
  const t = useTranslations("DraftEditor");
  const { href, review } = useDashboard();
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onPreview();
  }
  return (
    <form onSubmit={onSubmit} noValidate>
      <p>{t("editIntro")}</p>
      {review?.shelter_status === "waiting_for_review" && <p>{t("publishAfterApproval")}</p>}
      <h2>
        {t("textTitle")} <span className="demo-label">{t("suggestion")}</span>
      </h2>
      {draft.map(({ part, sources }) => (
        <DraftField
          key={part}
          name={part}
          value={parts[part]}
          onChange={(value) => setParts({ ...parts, [part]: value })}
          error={errors[part]}
          sources={sources}
          campaign={campaign}
          disabled={disabled}
        />
      ))}
      <PhotoTips campaign={campaign} />
      <div className="new-campaign-actions">
        <Button type="submit" disabled={disabled}>
          {t("preview")}
        </Button>
        <Link href={href} className="pk-button pk-button--secondary">
          {t("backToDashboard")}
        </Link>
      </div>
    </form>
  );
}
