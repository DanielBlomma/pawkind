"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import type { Locale } from "../../i18n/routing";
import type { OwnCampaign } from "../../lib/ownCampaign";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { ErrorSummary } from "../newCampaign/ErrorSummary";
import { useSteps } from "../newCampaign/useSteps";
import { CampaignEditor } from "./CampaignEditor";
import { textQueue } from "./textQueue";
import type { Edits } from "./useDraftText";

/**
 * The page of a saved draft: the same editor as step 3 of a new campaign, with the saved text. own: an API campaign. The
 * text and its language stay as they were when the page opened, also when another tab saves the draft.
 */
export function DraftEditor({ campaign, own }: { campaign: EditorCampaign; own?: OwnCampaign }) {
  const t = useTranslations("DraftEditor");
  const page = useLocale() as Locale;
  const [opened] = useState({ parts: campaign.parts, locale: campaign.locale ?? page });
  const { summary, errors, showErrors } = useSteps();
  const [queue] = useState(textQueue);
  const [edits, setEdits] = useState<Edits>(campaign.parts ?? {});
  return (
    <>
      <ErrorSummary ref={summary} errors={errors} />
      <h1>{t("editTitle")}</h1>
      <CampaignEditor campaign={{ ...campaign, ...opened }} own={own} queue={queue} edits={edits} setEdits={setEdits} errors={errors} showErrors={showErrors} />
    </>
  );
}
