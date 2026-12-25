import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import type { MouseEvent } from "react";

import { Link, useRouter } from "../../i18n/navigation";
import type { DraftParts } from "../../lib/draftParts";
import { useDashboard } from "../DashboardContext";
import type { Errors } from "../newCampaign/types";
import type { AutoSave } from "./useAutoSave";
import { useCheckParts } from "./useCheckParts";

/** onSend: only when the shelter can send. onBack: to step 2 of a new campaign. */
type Props = {
  parts: DraftParts;
  showErrors: (errors: Errors) => void;
  auto: AutoSave;
  onSend?: () => void;
  onBack?: () => void;
  disabled: boolean;
};

/** The buttons of the editor: Send to the moderator, only with valid parts, Back, and the link to the dashboard. */
export function EditorActions({ parts, showErrors, auto, onSend, onBack, disabled }: Props) {
  const t = useTranslations();
  const { href } = useDashboard();
  const router = useRouter();
  const valid = useCheckParts(showErrors);

  /** The dashboard shows the newest text, so the last save ends first. After a failed save, the tab keeps the text. */
  function leave(event: MouseEvent) {
    const newTab = event.metaKey || event.ctrlKey || event.shiftKey;
    if (auto.status !== "saving" || newTab) return;
    event.preventDefault();
    void auto.saveNow().then(() => router.push(href));
  }

  return (
    <div className="new-campaign-actions">
      {onSend && (
        <Button onClick={() => valid(parts) && onSend()} disabled={disabled}>
          {t("DraftEditor.send")}
        </Button>
      )}
      {onBack && (
        <Button variant="secondary" onClick={onBack} disabled={disabled}>
          {t("NewCampaign.back")}
        </Button>
      )}
      <Link href={href} onClick={leave} className="pk-button pk-button--secondary">
        {t("DraftEditor.backToDashboard")}
      </Link>
    </div>
  );
}
