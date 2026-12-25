import type { OwnCampaign } from "../../lib/ownCampaign";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import type { Errors } from "../newCampaign/types";
import { OwnEditor } from "./OwnEditor";
import { TabEditor } from "./TabEditor";
import type { Edits, SetEdits } from "./useDraftText";

export interface EditorProps {
  /** The facts, the photo and the saved text. No id: step 3 of a new campaign. */
  campaign: EditorCampaign;
  /** The campaign of the API (B-22). */
  own?: OwnCampaign;
  edits: Edits;
  setEdits: SetEdits;
  errors: Errors;
  showErrors: (errors: Errors) => void;
  onBack?: () => void;
}

/**
 * The one editor of the campaign text (B-179): step 3 of a new campaign and the page of a saved draft show it. An approved
 * own shelter keeps the campaign in the API, the others in the browser.
 */
export function CampaignEditor(props: EditorProps) {
  return useDashboard().api ? <OwnEditor {...props} /> : <TabEditor {...props} />;
}
