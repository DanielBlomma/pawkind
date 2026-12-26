import { useTranslations } from "next-intl";

import { draftTextMax } from "../../lib/draftParts";
import type { SaveStatus } from "./saveStatus";

/**
 * The hint of a text field, and the status of the automatic save in words for the field that changed last (B-180). The
 * polite region of each field is always on the page, so that a screen reader announces each new text.
 */
export function FieldHints({ id, status }: { id: string; status: SaveStatus | null }) {
  const t = useTranslations("DraftEditor");
  return (
    <div className="draft-hints">
      <span id={id} className="pk-hint">
        {t("partHint", { max: draftTextMax })}
      </span>
      <div role="status" className="draft-save-status" data-status={status ?? undefined}>
        {status && t(`saveStatus.${status}`, { max: draftTextMax })}
      </div>
    </div>
  );
}
