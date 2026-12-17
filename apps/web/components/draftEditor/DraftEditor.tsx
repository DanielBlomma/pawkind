"use client";

import { useTranslations } from "next-intl";

import type { NewCampaign } from "../../lib/newCampaignStore";
import { ErrorSummary } from "../newCampaign/ErrorSummary";
import { EditView } from "./EditView";
import { PreviewView } from "./PreviewView";
import { useDraftEditor } from "./useDraftEditor";

/** The draft editor and its preview. The edited text is state of this page until Approve and publish. */
export function DraftEditor({ campaign }: { campaign: NewCampaign }) {
  const t = useTranslations("DraftEditor");
  const { heading, summary, preview, show, ...edit } = useDraftEditor(campaign);
  return (
    <div className="draft-editor">
      <ErrorSummary ref={summary} errors={edit.errors} />
      <h1 ref={heading} tabIndex={-1}>
        {preview ? t("previewTitle") : t("editTitle")}
      </h1>
      {preview ? (
        <PreviewView campaign={campaign} parts={edit.parts} onBack={() => show(false)} />
      ) : (
        <EditView campaign={campaign} {...edit} />
      )}
    </div>
  );
}
