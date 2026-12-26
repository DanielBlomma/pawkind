import type { OwnCampaign } from "../../lib/ownCampaign";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import type { Errors } from "../newCampaign/types";
import { OwnEditor } from "./OwnEditor";
import { TabEditor } from "./TabEditor";
import type { TextQueue } from "./textQueue";
import type { Edits, SetEdits } from "./useDraftText";

export interface EditorProps {
  /** The facts, the photo and the saved text. */
  campaign: EditorCampaign;
  /** The campaign of the API (B-22). */
  own?: OwnCampaign;
  /** The saves of this draft. */
  queue: TextQueue;
  edits: Edits;
  setEdits: SetEdits;
  errors: Errors;
  showErrors: (errors: Errors) => void;
  /** To step 2: only in step 3 of a new campaign, which the browser keeps. */
  onBack?: () => void;
}

/**
 * The one editor of the campaign text (B-179): step 3 of a new campaign and the page of a saved draft show it. It saves the
 * text automatically (B-180). An approved own shelter keeps the campaign in the API, the others in the browser.
 */
export function CampaignEditor(props: EditorProps) {
  return useDashboard().api ? <OwnEditor {...props} /> : <TabEditor {...props} />;
}
