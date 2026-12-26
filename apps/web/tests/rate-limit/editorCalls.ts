import { createOwnCampaign, saveOwnRevision } from "../../lib/ownCampaignActions";
import { fetchOwnDraft, startOwnDraft } from "../../lib/ownDraftActions";
import { publishOwnUpdate } from "../../lib/ownUpdateActions";
import { bobbyDraft } from "../own-campaign/helpers";

const parts = bobbyDraft.revision.parts;

/** The server actions of the shelter editor that call a rate-limited endpoint of the API (B-33 T3). */
export const editorCalls = {
  create: () => createOwnCampaign("s", { key: "k", locale: "en", facts: bobbyDraft.facts }),
  revision: () => saveOwnRevision("s", "c", parts),
  update: () => publishOwnUpdate("s", "c", "en", "Bella walks."),
  draftStart: () => startOwnDraft("s", "c"),
  draftRead: () => fetchOwnDraft("s", "c"),
};

/** The result of each call for a 429 of the API. */
export const tooMany = {
  create: { error: "tooMany" },
  revision: { error: "tooMany" },
  update: "tooMany",
  draftStart: "tooMany",
  draftRead: "tooMany",
};
