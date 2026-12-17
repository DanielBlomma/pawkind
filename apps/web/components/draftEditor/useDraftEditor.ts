import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { Locale } from "../../i18n/routing";
import { makeDraft } from "../../lib/campaignDraft";
import { checkParts, draftTextMax, type DraftParts } from "../../lib/draftParts";
import type { NewCampaign } from "../../lib/newCampaignStore";
import type { Errors } from "../newCampaign/types";

/** The state of the editor: the template draft, the edited parts, the errors and the view (edit or preview). */
export function useDraftEditor(campaign: NewCampaign) {
  const t = useTranslations("DraftEditor");
  const draftT = useTranslations("CampaignDraft");
  const locale = useLocale() as Locale;
  const heading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const [draft] = useState(() => makeDraft(campaign, (key, values) => draftT(key, values), locale));
  const [parts, setParts] = useState(() => Object.fromEntries(draft.map((part) => [part.part, part.text])) as DraftParts);
  const [errors, setErrors] = useState<Errors>({});
  const [preview, setPreview] = useState(false);

  /** Changes the view and moves the focus to the heading, so a screen reader says the new heading. */
  function show(next: boolean) {
    flushSync(() => {
      setErrors({});
      setPreview(next);
    });
    heading.current?.focus();
  }

  /** Preview only when each part is valid. Otherwise, the error summary gets the focus (B-12 pattern). */
  function onPreview() {
    const found: Errors = {};
    for (const [name, error] of Object.entries(checkParts(parts))) {
      found[name] = t(`errors.${error}.${name as keyof DraftParts}`, { max: draftTextMax });
    }
    if (Object.keys(found).length === 0) return show(true);
    flushSync(() => setErrors(found));
    summary.current?.focus();
  }

  return { heading, summary, draft, parts, setParts, errors, preview, show, onPreview };
}
