import { draftPartNames, type DraftParts } from "../../lib/draftParts";
import type { OwnCampaign } from "../../lib/ownCampaign";
import { publishOwnRevision, saveOwnRevision } from "../../lib/ownCampaignActions";
import { useDashboard } from "../DashboardContext";
import { useOwnCall } from "./useOwnCall";

const same = (a: DraftParts, b: DraftParts) => draftPartNames.every((name) => a[name] === b[name]);

/**
 * The save and the publish of a draft of an approved own shelter in the API (B-22). On "stale", the editor gets the
 * text of the newest revision. Without own, it does nothing.
 */
export function useOwnSync(own: OwnCampaign | undefined, setParts: (parts: DraftParts) => void) {
  const { shelterId } = useDashboard();
  const { busy, current, error, call, release, clear } = useOwnCall(own);

  /** A new revision only when the text changed. True when the newest revision has this text. */
  async function save(parts: DraftParts) {
    if (!current || same(parts, current.revision.parts)) return true;
    const result = await call(() => saveOwnRevision(shelterId, current.id, parts));
    if (!result) return false;
    release("error" in result ? result.error : null);
    return !("error" in result);
  }

  /** Sends the revision of the preview. True after the publish: the page then stays busy until the dashboard opens. */
  async function publish() {
    if (!current) return false;
    const result = await call(() => publishOwnRevision(shelterId, current.id, current.revision.number));
    if (!result) return false;
    if (!("error" in result)) return true;
    if (result.campaign) setParts(result.campaign.revision.parts);
    release(result.error);
    return false;
  }

  return { busy, error, save, publish, clear };
}
