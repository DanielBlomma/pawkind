import type { FactsInput } from "../../lib/newCampaign";
import { draftOf } from "../../lib/newCampaignDraft";
import { CampaignEditor } from "../draftEditor/CampaignEditor";
import type { Photo, StepProps } from "./types";
import type { BrowserDraft } from "./useBrowserDraft";

type Props = StepProps & Omit<BrowserDraft, "accept"> & { photo: Photo; facts: FactsInput };

/** Step 3: the editor of the campaign text with the live preview (B-179). It keeps the draft in the browser at once (B-180). */
export function TextStep({ id, locale, factsLocale, photo, facts, goTo, ...editor }: Props) {
  const draft = draftOf(photo, facts);
  return draft && <CampaignEditor campaign={{ id, locale, factsLocale, ...draft }} onBack={() => goTo(2)} {...editor} />;
}
