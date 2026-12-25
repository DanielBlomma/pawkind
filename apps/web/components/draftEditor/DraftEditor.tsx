"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import type { OwnCampaign } from "../../lib/ownCampaign";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { ErrorSummary } from "../newCampaign/ErrorSummary";
import { useSteps } from "../newCampaign/useSteps";
import { CampaignEditor } from "./CampaignEditor";
import type { Edits } from "./useDraftText";

/** The page of a saved draft: the same editor as step 3 of a new campaign, with the saved text. own: an API campaign. */
export function DraftEditor({ campaign, own }: { campaign: EditorCampaign; own?: OwnCampaign }) {
  const t = useTranslations("DraftEditor");
  const { summary, errors, showErrors } = useSteps();
  const [edits, setEdits] = useState<Edits>(campaign.parts ?? {});
  return (
    <>
      <ErrorSummary ref={summary} errors={errors} />
      <h1>{t("editTitle")}</h1>
      <CampaignEditor campaign={campaign} own={own} edits={edits} setEdits={setEdits} errors={errors} showErrors={showErrors} />
    </>
  );
}
