import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { DraftParts } from "../../lib/draftParts";
import { useDashboard } from "../DashboardContext";
import type { Errors } from "../newCampaign/types";
import { useCheckParts } from "./useCheckParts";

/** onSend: only when the shelter can send. onBack: to step 2 of a new campaign, else a link opens the dashboard. */
type Props = {
  parts: DraftParts;
  showErrors: (errors: Errors) => void;
  onSend?: () => void;
  onSave: () => void;
  onBack?: () => void;
  disabled: boolean;
};

/** The buttons of the editor: Send to the moderator and Save as draft, each only with valid parts, and Back. */
export function EditorActions({ parts, showErrors, onSend, onSave, onBack, disabled }: Props) {
  const t = useTranslations("NewCampaign");
  const editor = useTranslations("DraftEditor");
  const { href } = useDashboard();
  const valid = useCheckParts(showErrors);
  return (
    <div className="new-campaign-actions">
      {onSend && (
        <Button onClick={() => valid(parts) && onSend()} disabled={disabled}>
          {editor("send")}
        </Button>
      )}
      <Button variant={onSend ? "secondary" : "primary"} onClick={() => valid(parts) && onSave()} disabled={disabled}>
        {t("save")}
      </Button>
      {onBack ? (
        <Button variant="secondary" onClick={onBack} disabled={disabled}>
          {t("back")}
        </Button>
      ) : (
        <Link href={href} className="pk-button pk-button--secondary">
          {editor("backToDashboard")}
        </Link>
      )}
    </div>
  );
}
