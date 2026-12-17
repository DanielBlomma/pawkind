import { fireEvent, screen } from "@testing-library/react";

import { UpdateForm } from "../../components/campaignUpdate/UpdateForm";
import { campaignUpdatesKey, parseUpdates } from "../../lib/campaignUpdates";
import { button, field, messages, renderIn, selectFile } from "../new-campaign/helpers";

/** Shared helpers of the update form tests. */
export const texts = (locale: "en" | "ms") => messages[locale].Update;
export const stored = () => parseUpdates(sessionStorage.getItem(campaignUpdatesKey));

export function renderForm(locale: "en" | "ms") {
  return renderIn(locale, <UpdateForm campaignId="milo-vaccines" campaignName="Vaccines for Milo" />);
}

/** Types the text, selects the photo and opens the preview. */
export async function toPreview(locale: "en" | "ms", text: string, photo?: File) {
  const t = texts(locale);
  fireEvent.change(field(t.textLabel), { target: { value: text } });
  if (photo) await selectFile(t.photoLabel, photo);
  fireEvent.click(button(t.preview));
  return screen.getByRole("heading", { level: 1 });
}
