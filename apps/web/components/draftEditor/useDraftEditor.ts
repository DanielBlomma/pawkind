import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { Locale } from "../../i18n/routing";
import { makeDraft } from "../../lib/campaignDraft";
import { trimParts, type DraftParts } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import type { Errors } from "../newCampaign/types";
import { partErrors, type SaveParts } from "./partErrors";

/** The state of the editor: the draft, the parts, the errors and the view. saved is the text of the API (B-22). */
export function useDraftEditor(campaign: EditorCampaign, saved?: DraftParts) {
  const t = useTranslations("DraftEditor");
  const draftT = useTranslations("CampaignDraft");
  const locale = useLocale() as Locale;
  const heading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const [draft] = useState(() => makeDraft(campaign, (key, values) => draftT(key, values), locale));
  const [parts, setParts] = useState(() => saved ?? (Object.fromEntries(draft.map((p) => [p.part, p.text])) as DraftParts));
  const [errors, setErrors] = useState<Errors>({});
  const [preview, setPreview] = useState(false);

  /** Changes the view and moves the focus to the heading, so a screen reader says it. */
  function show(next: boolean) {
    flushSync(() => {
      setErrors({});
      setPreview(next);
    });
    heading.current?.focus();
  }

  /** Preview when each part is valid and save (if any) keeps it. Else the error summary gets the focus. */
  async function onPreview(save?: SaveParts) {
    const found = partErrors(parts, t);
    if (Object.keys(found).length === 0) {
      if (!save || (await save(trimParts(parts)))) show(true);
      return;
    }
    flushSync(() => setErrors(found));
    summary.current?.focus();
  }

  return { heading, summary, draft, parts, setParts, errors, preview, show, onPreview };
}
