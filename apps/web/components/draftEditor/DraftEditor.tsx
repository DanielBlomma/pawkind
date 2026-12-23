"use client";

import { useTranslations } from "next-intl";

import type { OwnCampaign } from "../../lib/ownCampaign";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useHydrated } from "../../lib/useHydrated";
import { ErrorSummary } from "../newCampaign/ErrorSummary";
import { DraftSourceLabel } from "./DraftSourceLabel";
import { EditView } from "./EditView";
import { OwnErrorMessage } from "./OwnErrorMessage";
import { PreviewView } from "./PreviewView";
import { useAiDraft } from "./useAiDraft";
import { useDraftEditor } from "./useDraftEditor";
import { useOwnEditor } from "./useOwnEditor";

type Props = { campaign: EditorCampaign; own?: OwnCampaign };

/** The editor and its preview. Controls wait for the hydration (#2413). own: an API campaign (B-22). */
export function DraftEditor({ campaign, own }: Props) {
  const t = useTranslations("DraftEditor");
  const { heading, summary, preview, show, onPreview, ...edit } = useDraftEditor(campaign, own?.revision.parts);
  const { api, sync, send, language, campaign: shown } = useOwnEditor(campaign, own, edit.setParts);
  const source = useAiDraft(own, edit.setParts);
  const hydrated = useHydrated();
  function back() {
    sync.clear();
    show(false);
  }
  return (
    <div className="draft-editor">
      <ErrorSummary ref={summary} errors={edit.errors} />
      <h1 ref={heading} tabIndex={-1}>
        {preview ? t("previewTitle") : t("editTitle")}
      </h1>
      {sync.error && <OwnErrorMessage error={sync.error} missing={sync.missing} />}
      {!preview && <DraftSourceLabel source={source} />}
      {preview ? (
        <PreviewView campaign={shown} parts={edit.parts} onBack={back} own={send} />
      ) : (
        <EditView
          campaign={shown}
          {...edit}
          language={language}
          onPreview={() => onPreview(api ? sync.save : undefined)}
          disabled={!hydrated || sync.busy || source === "waiting"}
        />
      )}
    </div>
  );
}
