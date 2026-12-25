import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { useHydrated } from "../../lib/useHydrated";
import { useDashboard } from "../DashboardContext";
import { ReviewStatus } from "../login/ReviewStatus";
import type { EditorProps } from "./CampaignEditor";
import { EditNotes } from "./EditNotes";
import { EditorActions } from "./EditorActions";
import { EditorForm } from "./EditorForm";
import { useDraftCopy } from "./useDraftCopy";
import { useDraftText } from "./useDraftText";
import { useTabSave } from "./useTabSave";

/**
 * The editor of a campaign in the browser: of the demo store, or of the tab of a shelter that is not approved. Only the
 * demo can send (#3517). The other shelter sees its review status in place of the button (B-62, B-65).
 */
export function TabEditor({ campaign, queue, edits, setEdits, errors, showErrors, onBack }: EditorProps) {
  const t = useTranslations("DraftEditor");
  const { canPublish, review } = useDashboard();
  const text = useDraftText(campaign, edits, setEdits);
  const { auto, send, busy, failed } = useTabSave(campaign, text, queue, Boolean(onBack));
  useDraftCopy({ id: campaign.id, status: auto.status, text, setEdits, isNew: Boolean(onBack) });
  const disabled = !useHydrated() || busy;
  return (
    <>
      <EditNotes source={campaign.parts ? "none" : "template"} campaign={campaign} />
      <EditorForm campaign={campaign} text={text} errors={errors} status={auto.status} disabled={disabled}>
        {failed && <StatusMessage tone="danger" title={t("sendError")} className="donate-error" />}
        {!canPublish && review && <ReviewStatus review={review} />}
        <EditorActions
          parts={text.parts}
          showErrors={showErrors}
          auto={auto}
          onSend={canPublish ? send : undefined}
          onBack={onBack}
          disabled={disabled}
        />
      </EditorForm>
    </>
  );
}
