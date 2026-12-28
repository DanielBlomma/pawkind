import { ownPath } from "./ownCampaign";

/**
 * The evidence files on their way to the API (B-156), by the id of the draft. They are only in the memory of the page,
 * because a file of 5 MB is too large for sessionStorage. The next page of the app finds them, but a reload loses them.
 */
export const evidenceOnItsWay = new Map<string, File>();

const evidencePath = (shelterId: string, id: string) => `/api${ownPath(shelterId, id)}/evidence`;

/** conflict: the API has another file, or the campaign is sent. refused: the API cannot keep it. unknown: no sure answer. */
export type EvidenceResult = "saved" | "refused" | "conflict" | "unknown";

/** Sends the file. The same file again, after a lost answer, is safe. Without a sure answer, the file stays on its way. */
export async function uploadEvidence(shelterId: string, id: string, file: File): Promise<EvidenceResult> {
  evidenceOnItsWay.set(id, file);
  const body = new FormData();
  body.append("file", file);
  // No network gives no answer.
  const response = await fetch(evidencePath(shelterId, id), { method: "PUT", body }).catch(() => null);
  const result = resultOf(response?.status);
  if (result !== "unknown") evidenceOnItsWay.delete(id);
  return result;
}

function resultOf(status?: number): EvidenceResult {
  if (status === 204) return "saved";
  if (status === 409) return "conflict";
  return status && [413, 415, 422].includes(status) ? "refused" : "unknown";
}

/** True when the API has the file. null: no sure answer. */
export async function evidenceSaved(shelterId: string, id: string): Promise<boolean | null> {
  try {
    const response = await fetch(`${evidencePath(shelterId, id)}/status`);
    const { saved } = (await response.json()) as { saved?: unknown };
    return response.ok && typeof saved === "boolean" ? saved : null;
  } catch {
    return null;
  }
}
