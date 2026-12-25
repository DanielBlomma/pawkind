"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

import type { OwnCampaign } from "../../lib/ownCampaign";
import { editorCampaign, ownStatusKey } from "../../lib/ownCampaignMap";
import { keepPending, readPending } from "../../lib/pendingDraft";
import { useDashboard } from "../DashboardContext";
import { DonationsError } from "../DonationsError";
import { DraftEditor } from "./DraftEditor";
import { DraftEditorPage } from "./DraftEditorPage";
import { PublishedView } from "./PublishedView";

/**
 * Screen 6 for an approved own shelter: the campaign of the API (B-22). found is null when the API does not answer.
 * Only a draft can be edited; another status shows the preview with the status. photo: the first photo in the API.
 */
export function OwnDraft({ id, found, photo }: { id: string; found: OwnCampaign | "not-found" | null; photo?: string | null }) {
  const t = useTranslations("DraftEditor");
  const { query, shelterId } = useDashboard();
  // The draft page is open, so the form has nothing to do again (useCreateDraft).
  useEffect(() => {
    if (readPending(shelterId)?.id === id) keepPending(shelterId, null);
  }, [shelterId, id]);
  // A draft of the time when the shelter waited for review is in the tab, until the first save moves it to the API.
  if (found === "not-found") return <DraftEditorPage id={id} />;
  if (!found) {
    return (
      <>
        <h1>{t("editTitle")}</h1>
        <DonationsError href={`/shelters/drafts/${encodeURIComponent(id)}${query}`} message="OwnCampaign.loadError" />
      </>
    );
  }
  const campaign = { ...editorCampaign(found), photo: photo ?? undefined };
  if (found.status !== "draft") return <PublishedView campaign={campaign} parts={found.revision.parts} status={ownStatusKey[found.status]} />;
  return <DraftEditor campaign={campaign} own={found} />;
}
