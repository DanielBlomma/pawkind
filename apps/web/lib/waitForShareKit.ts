import type { ShareKit } from "./shareKit";
import { fetchShareKit } from "./shareKitActions";

const pollMs = 2000;
const pause = () => new Promise((done) => setTimeout(done, pollMs));

/**
 * Reads the Share kit (B-139) until it is not in progress, or until wanted() is false (the shelter closed it). The API
 * ends the wait at the deadline of the job. retry is only for the first read ("Try again"). null: no answer.
 */
export async function waitForShareKit(shelterId: string, id: string, retry: boolean, wanted: () => boolean) {
  // A server action rejects when the browser cannot reach the web server.
  const read = (again: boolean) => fetchShareKit(shelterId, id, again).catch((): ShareKit | null => null);
  let kit = await read(retry);
  while (kit?.state === "in_progress" && wanted()) {
    await pause();
    if (!wanted()) break;
    kit = await read(false);
  }
  return kit;
}
