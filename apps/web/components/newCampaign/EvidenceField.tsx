import { useTranslations } from "next-intl";

import { isEvidenceFile } from "../../lib/newCampaign";
import { FileField } from "./FileField";
import type { FactsProps } from "./types";

/** The evidence of the need: one photo or PDF. It stays in the browser until Save, which keeps only its name. */
export function EvidenceField({ facts, setFacts, errors }: FactsProps) {
  const t = useTranslations("NewCampaign");
  // A file that the step does not accept is not kept: the field shows only its error.
  const kept = facts.evidence && isEvidenceFile(facts.evidence) ? facts.evidence.name : undefined;
  return (
    <FileField
      id="evidence"
      accept="image/*,application/pdf"
      label={t("evidenceLabel")}
      hint={t("evidenceHint")}
      error={errors.evidence}
      selected={kept}
      onFile={(file) => setFacts((current) => ({ ...current, evidence: file }))}
    />
  );
}
