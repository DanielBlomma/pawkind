import type { Evidence } from "./evidenceFile";

/**
 * The evidence files on their way to the API (B-156), by the id of the draft. They are only in the memory of the page,
 * because a file of 5 MB is too large for sessionStorage. The next page of the app finds them, but a reload loses them.
 */
export const evidenceOnItsWay = new Map<string, File>();

/** The API made the draft of the form. Its page sends the file (useOwnEvidence), when the form has one. */
export function handOverEvidence(id: string, evidence: Evidence) {
  if (evidence instanceof File) evidenceOnItsWay.set(id, evidence);
}
