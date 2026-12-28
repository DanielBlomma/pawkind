import { evidenceError } from "../../lib/evidenceFile";
import { EvidenceFileField } from "./EvidenceFileField";
import type { FactsProps } from "./types";

/** The evidence of the need: one photo or PDF. After Continue, an approved shelter sends it to the API (useOwnEvidence). */
export function EvidenceField({ facts: { evidence }, setFacts, errors }: FactsProps) {
  // The field names only a file that it has: not a file that the step does not accept, and not a file that a reload lost.
  const kept = evidence instanceof File && !evidenceError(evidence) ? evidence.name : undefined;
  return <EvidenceFileField error={errors.evidence} selected={kept} onFile={(file) => setFacts((current) => ({ ...current, evidence: file }))} />;
}
