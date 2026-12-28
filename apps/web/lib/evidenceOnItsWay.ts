import type { Evidence } from "./evidenceFile";
import { putEvidence, type EvidenceResult } from "./ownEvidence";

/**
 * The evidence files on their way to the API (B-156), by the id of the draft. They are only in the memory of the page,
 * because a file of 5 MB is too large for sessionStorage. The next page of the app finds them, but a reload loses them.
 * sending: the upload that runs now.
 */
export const evidenceOnItsWay = new Map<string, { file: File; sending?: Promise<EvidenceResult> }>();

/** The API made the draft of the form. Its page sends the file (useOwnEvidence), when the form has one. */
export function handOverEvidence(id: string, evidence: Evidence) {
  if (evidence instanceof File) evidenceOnItsWay.set(id, { file: evidence });
}

/**
 * Sends the file. One upload runs at a time: a page that opens again during it gets its result. Without a sure answer, the
 * file stays on its way.
 */
export function uploadEvidence(shelterId: string, id: string, file: File): Promise<EvidenceResult> {
  const running = evidenceOnItsWay.get(id)?.sending;
  if (running) return running;
  const sending = putEvidence(shelterId, id, file).then((result) => {
    if (result === "unknown") evidenceOnItsWay.set(id, { file });
    else evidenceOnItsWay.delete(id);
    return result;
  });
  evidenceOnItsWay.set(id, { file, sending });
  return sending;
}
