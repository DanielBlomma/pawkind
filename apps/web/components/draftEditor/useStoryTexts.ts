import { createTranslator, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import type { Locale } from "../../i18n/routing";
import { otherLang } from "../../lib/otherLang";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { storyTexts, type DraftTranslate } from "../../lib/storyTexts";

async function loadTranslate(locale: Locale): Promise<DraftTranslate> {
  const { default: messages } = await import(`../../messages/${locale}.json`);
  const t = createTranslator({ locale, messages, namespace: "CampaignDraft" });
  return (key, values) => t(key, values);
}

/**
 * The fixed story texts in the language of the saved text, or in the page language for a new text. The page has only the
 * messages of its own language, so the other language loads first. failed: it did not load.
 */
export function useStoryTexts(campaign: EditorCampaign) {
  const page = useTranslations("CampaignDraft");
  const other = otherLang(campaign.locale, useLocale() as Locale);
  const [loaded, setLoaded] = useState<{ t?: DraftTranslate; failed: boolean }>({ failed: false });
  useEffect(() => {
    if (!other) return;
    void loadTranslate(other).then(
      (t) => setLoaded({ t, failed: false }),
      () => setLoaded({ failed: true }),
    );
  }, [other]);
  const t: DraftTranslate | undefined = other ? loaded.t : (key, values) => page(key, values);
  return { texts: t ? storyTexts(campaign, t) : [], failed: loaded.failed };
}
