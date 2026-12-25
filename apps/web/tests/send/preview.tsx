import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { bobbyDraft, renderOwn } from "../own-campaign/helpers";
import { ready } from "../own-campaign/ready";

/** Opens the editor of the API draft of Bobby without a photo, with its live preview and the send (B-66). */
export async function openPreview(photo: string | null = null) {
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} photo={photo} />);
  await ready();
}
