import { cleanup, screen } from "@testing-library/react";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { NewCampaignPage } from "../../components/newCampaign/NewCampaignPage";
import { fillToReview } from "../new-campaign/flow";
import { messages, renderIn, type } from "../new-campaign/helpers";
import { slow } from "../auto-save/slow";

export type Lang = "en" | "ms";
export const story = "Bobby likes walks.";
export const savedText = (locale: Lang) => messages[locale].DraftEditor.saveStatus;

/** Opens the page of the address, as the app does it after a click or a reload. */
export function openAddress(locale: Lang, path = location.pathname) {
  cleanup();
  history.replaceState(null, "", path);
  const id = /\/shelters\/drafts\/([^/]+)$/.exec(path)?.[1];
  renderIn(locale, id ? <DraftEditorPage id={id} /> : <NewCampaignPage />);
}

export const openNew = (locale: Lang) => openAddress(locale, `/${locale}/shelters/new`);

/** Fills the three steps while the storage is full, and waits for the error of the typed story. */
export async function failFirstSave(locale: Lang) {
  openNew(locale);
  await fillToReview(messages[locale].NewCampaign);
  await screen.findByText(savedText(locale).failed);
  type(messages[locale].DraftEditor.parts.story, story);
  await screen.findByText(savedText(locale).saving);
  await screen.findByText(savedText(locale).failed, undefined, slow);
}
