import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Link } from "../../i18n/navigation";
import type { DraftPart } from "../../lib/campaignDraft";
import type { DraftParts } from "../../lib/draftParts";
import type { NewCampaign } from "../../lib/newCampaignStore";
import type { Errors } from "../newCampaign/types";
import { DraftField } from "./DraftField";
import { PhotoTips } from "./PhotoTips";
import { useDashboard } from "../DashboardContext";

interface Props {
  campaign: NewCampaign;
  draft: DraftPart[];
  parts: DraftParts;
  setParts: (parts: DraftParts) => void;
  errors: Errors;
  onPreview: () => void;
}

/** Each part of the draft with its source facts, then the photo tips. Publish is only in the preview. */
export function EditView({ campaign, draft, parts, setParts, errors, onPreview }: Props) {
  const t = useTranslations("DraftEditor");
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onPreview();
  }
  return (
    <form onSubmit={onSubmit} noValidate>
      <p>{t("editIntro")}</p>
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
        />
      ))}
      <PhotoTips campaign={campaign} />
      <div className="new-campaign-actions">
        <Button type="submit">{t("preview")}</Button>
        <Link href={useDashboard().href} className="pk-button pk-button--secondary">
          {t("backToDashboard")}
        </Link>
      </div>
    </form>
  );
}
