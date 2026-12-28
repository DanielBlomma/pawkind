import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { evidenceOnItsWay } from "../../lib/evidenceOnItsWay";
import { bobbyDraft, messages, renderOwn } from "../own-campaign/helpers";
import { ready } from "../own-campaign/ready";

export type Loc = "en" | "ms";
export const textsOf = (locale: Loc) => ({ ...messages[locale].NewCampaign, evidence: messages[locale].DraftEditor.evidence });

/** Each test starts with no file on its way. */
export function resetEvidence() {
  beforeEach(() => {
    sessionStorage.clear();
    evidenceOnItsWay.clear();
  });
  afterEach(() => (cleanup(), vi.unstubAllGlobals()));
}

/** The draft page of Bobby, with a photo in the API. */
export async function openDraft(locale: Loc = "en") {
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} photo="/photo" />, locale);
  await ready(locale);
}

export const evidenceField = (locale: Loc = "en") => screen.queryByLabelText(messages[locale].NewCampaign.evidenceLabel) as HTMLInputElement | null;

export async function selectEvidence(file: File, locale: Loc = "en") {
  fireEvent.change(await screen.findByLabelText(messages[locale].NewCampaign.evidenceLabel), { target: { files: [file] } });
}
