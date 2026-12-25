import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { DemoRejected } from "../demo/DemoRejected";
import { DraftSourceLabel } from "./DraftSourceLabel";
import type { DraftSource } from "./useAiDraft";

/** The notes above the edit fields: why the demo moderator rejected the campaign, and the source of the draft text. */
export function EditNotes({ source, campaign }: { source: DraftSource; campaign: EditorCampaign }) {
  return (
    <>
      {campaign.reason && <DemoRejected reason={campaign.reason} reasonLocale={campaign.reasonLocale} />}
      <DraftSourceLabel source={source} />
    </>
  );
}
