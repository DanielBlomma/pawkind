import type { AiDraft } from "./ownDraft";
import { fetchOwnDraft, startOwnDraft } from "./ownDraftActions";

const pollMs = 2000;
const pause = () => new Promise((done) => setTimeout(done, pollMs));

/**
 * Starts the AI draft (B-28), then reads its state until it is not in progress. The API ends the wait at the deadline
 * of the job. null: the API does not answer.
 */
export async function waitForDraft(shelterId: string, id: string, stopped: () => boolean) {
  // A server action rejects when the browser cannot reach the web server.
  let draft: AiDraft | null = await startOwnDraft(shelterId, id).catch(() => null);
  while (draft?.state === "in_progress" && !stopped()) {
    await pause();
    draft = await fetchOwnDraft(shelterId, id).catch(() => null);
  }
  return draft;
}
