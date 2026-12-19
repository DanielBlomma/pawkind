import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { saveNewCampaign } from "../../lib/newCampaignStore";
import { bobby } from "../draft-editor/helpers";
import { approved, renderOwn } from "./helpers";

/** A draft of the tab from the time when the shelter waited, opened in the editor after the approval (B-22). */
export function openTabDraft() {
  const saved = saveNewCampaign({ ...bobby, evidenceType: "application/pdf" }, approved.draftsKey);
  history.replaceState(null, "", `/en/shelters/drafts/${saved.id}?dashboard=own`);
  renderOwn(<DraftEditorPage id={saved.id} />);
}
