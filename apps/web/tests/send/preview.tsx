import { screen } from "@testing-library/react";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { bobbyDraft, click, messages, renderOwn } from "../own-campaign/helpers";
import { ready } from "../own-campaign/ready";

/** Opens the editor of the API draft of Bobby without a photo, then its preview with the send (B-66). */
export async function openPreview(photo: string | null = null) {
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} photo={photo} />);
  await ready();
  click(messages.en.DraftEditor.preview);
  await screen.findByRole("article");
}
