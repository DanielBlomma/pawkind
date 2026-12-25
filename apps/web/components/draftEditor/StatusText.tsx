import { useTranslations } from "next-intl";

import { draftTextMax } from "../../lib/draftParts";
import type { SaveStatus } from "./saveStatus";

/**
 * The status of the automatic save in words (B-180). The polite region is always on the page, so that a screen reader
 * announces each new text. It is empty until the first change.
 */
export function StatusText({ status }: { status: SaveStatus | null }) {
  const t = useTranslations("DraftEditor.saveStatus");
  return (
    <div role="status" className="draft-save-status" data-status={status ?? undefined}>
      {status && t(status, { max: draftTextMax })}
    </div>
  );
}
