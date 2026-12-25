import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { useHydrated } from "../../lib/useHydrated";
import { useDashboard } from "../DashboardContext";
import { ReviewStatus } from "../login/ReviewStatus";
import type { EditorProps } from "./CampaignEditor";
import { EditNotes } from "./EditNotes";
import { EditorActions } from "./EditorActions";
import { EditorForm } from "./EditorForm";
import { useDraftText } from "./useDraftText";
import { useTabSave } from "./useTabSave";

/**
 * The editor of a campaign in the browser: of the demo store, or of the tab of a shelter that is not approved. Only the
 * demo can send (#3517). The other shelter sees its review status in place of the button (B-62, B-65).
 */
export function TabEditor({ campaign, edits, setEdits, errors, showErrors, onBack }: EditorProps) {
  const t = useTranslations();
  const { canPublish, review } = useDashboard();
  const text = useDraftText(campaign, edits, setEdits);
  const { save, send, busy, failed } = useTabSave(campaign, text);
  const disabled = !useHydrated() || busy;
  const errorTitle = failed === "send" ? "DraftEditor.sendError" : "NewCampaign.saveError";
  return (
    <>
      <EditNotes source={campaign.parts ? "none" : "template"} campaign={campaign} />
      <EditorForm campaign={campaign} text={text} errors={errors} disabled={disabled}>
        {failed && <StatusMessage tone="danger" title={t(errorTitle)} className="donate-error" />}
        {!canPublish && review && <ReviewStatus review={review} />}
        <EditorActions
          parts={text.parts}
          showErrors={showErrors}
          onSend={canPublish ? send : undefined}
          onSave={save}
          onBack={onBack}
          disabled={disabled}
        />
      </EditorForm>
    </>
  );
}
