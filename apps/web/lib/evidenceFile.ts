/** The types of an evidence file that the API keeps (services/api/app/evidence/file.py). */
export const evidenceTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
/** The same maximum as the API (MAX_PHOTO_BYTES in services/api/app/photos/clean.py). */
export const maxEvidenceBytes = 5 * 1024 * 1024;

export type EvidenceFileError = "type" | "empty" | "size";

/** Why the API cannot keep this file, or undefined. The API also reads the content of the file. */
export function evidenceFileError(file: File): EvidenceFileError | undefined {
  if (!evidenceTypes.includes(file.type)) return "type";
  if (file.size === 0) return "empty";
  return file.size > maxEvidenceBytes ? "size" : undefined;
}

/** The evidence of the form. After a reload, only the name and the type of the file of an earlier request (factsOf). */
export type Evidence = File | Pick<File, "name" | "type"> | null;
export type EvidenceError = "required" | EvidenceFileError;

/** The error of the evidence of the form. The facts of an earlier request have no file to check. */
export function evidenceError(evidence: Evidence): EvidenceError | undefined {
  if (!evidence) return "required";
  return evidence instanceof File ? evidenceFileError(evidence) : undefined;
}
