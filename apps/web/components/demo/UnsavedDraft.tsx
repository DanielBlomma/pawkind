import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

import type { Locale } from "../../i18n/routing";
import type { UnsavedDemo } from "../../lib/demo/openUnsaved";
import { loadTranslate } from "../../lib/loadTranslate";
import { otherLang } from "../../lib/otherLang";
import { NewCampaignForm } from "../newCampaign/NewCampaignForm";

/**
 * Step 3 with the unsaved campaign of the tab (B-196). When the text is not in the page language, the template of its
 * language loads first, so the parts with no edit still follow the facts. If it does not load, each part stays as it was.
 */
export function UnsavedDraft({ unsaved }: { unsaved: UnsavedDemo }) {
  const other = otherLang(unsaved.locale, useLocale() as Locale);
  const [opened, setOpened] = useState(other ? null : unsaved);
  useEffect(() => {
    if (!other) return;
    void loadTranslate(other).then(
      (translate) => setOpened({ ...unsaved, translate }),
      () => setOpened({ ...unsaved, edits: { ...unsaved.edits, ...unsaved.parts } }),
    );
  }, [other, unsaved]);
  return opened && <NewCampaignForm unsaved={opened} />;
}
