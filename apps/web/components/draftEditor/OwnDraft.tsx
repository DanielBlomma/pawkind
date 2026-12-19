"use client";

import { useTranslations } from "next-intl";

import type { OwnCampaign } from "../../lib/ownCampaign";
import { editorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import { DonationsError } from "../DonationsError";
import { DraftEditor } from "./DraftEditor";
import { DraftNotFound } from "./DraftNotFound";
import { PublishedView } from "./PublishedView";

/**
 * Screen 6 for an approved own shelter: the campaign of the API (B-22). found is null when the API does not answer.
 * Only a draft can be edited; another status shows the preview with the status.
 */
export function OwnDraft({ id, found }: { id: string; found: OwnCampaign | "not-found" | null }) {
  const t = useTranslations("DraftEditor");
  const { query } = useDashboard();
  if (found === "not-found") return <DraftNotFound own />;
  if (!found) {
    return (
      <>
        <h1>{t("editTitle")}</h1>
        <DonationsError href={`/shelters/drafts/${encodeURIComponent(id)}${query}`} message="OwnCampaign.loadError" />
      </>
    );
  }
  const campaign = editorCampaign(found);
  if (found.status !== "draft") return <PublishedView campaign={campaign} parts={found.revision.parts} status={found.status} />;
  return <DraftEditor campaign={campaign} own={found} />;
}
