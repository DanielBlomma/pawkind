import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { DraftSource } from "./useAiDraft";

const tones = { waiting: "info", ai: "info", template: "info", error: "danger" } as const;

/** One short label above the text: the AI draft, the template draft, the wait, or the error of the API (B-28). */
export function DraftSourceLabel({ source }: { source: DraftSource }) {
  const t = useTranslations("AiDraft");
  if (source === "none") return null;
  return (
    <StatusMessage tone={tones[source]} title={t(`${source}.title`)} className="draft-source">
      <p>{t(`${source}.text`)}</p>
    </StatusMessage>
  );
}
