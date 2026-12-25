import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { CreateErrorMessage } from "./CreateErrorMessage";
import type { CreateDraft } from "./useCreateDraft";

/** The buttons of step 2. When Continue makes the draft in the API, one line first says that the facts then lock. */
export function FactsActions({ draft, onBack }: { draft: CreateDraft; onBack: () => void }) {
  const t = useTranslations("NewCampaign");
  return (
    <>
      {draft.error && <CreateErrorMessage error={draft.error} />}
      {draft.create && <p>{t("factsLock")}</p>}
      <div className="new-campaign-actions">
        <Button type="submit" disabled={draft.busy}>
          {t("continue")}
        </Button>
        <Button variant="secondary" onClick={onBack} disabled={draft.photoLocked}>
          {t("back")}
        </Button>
      </div>
    </>
  );
}
