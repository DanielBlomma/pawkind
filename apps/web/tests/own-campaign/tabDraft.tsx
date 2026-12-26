import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { ownDraftsKey } from "../../lib/newCampaignStore";
import { saveNewCampaign } from "../../lib/saveNewCampaign";
import { bobby } from "../draft-editor/helpers";
import { approved, renderOwn } from "./helpers";

/** The tab key of the drafts of the approved shelter from the time when it waited for review. */
export const tabKey = ownDraftsKey(approved.shelterId);

/** The photo hash of the tab draft (B-33). */
export const tabPhotoSha256 = "ab".repeat(32);

/** A draft of the tab from the time when the shelter waited, opened in the editor after the approval (B-22). */
export function openTabDraft() {
  const saved = saveNewCampaign({ ...bobby, evidenceType: "application/pdf", photoSha256: tabPhotoSha256 }, tabKey);
  history.replaceState(null, "", `/en/shelters/drafts/${saved.id}?dashboard=own`);
  renderOwn(<DraftEditorPage id={saved.id} />);
}
