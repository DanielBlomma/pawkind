import { Button } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { otherLang } from "../../lib/otherLang";
import { KeepPlace } from "./KeepPlace";
import { SuggestionItem } from "./SuggestionItem";
import { SuggestionsAnnounce } from "./SuggestionsAnnounce";
import { useStorySuggestions, type SuggestionsProps } from "./useStorySuggestions";

/**
 * The text suggestions next to the story field (B-180). A push puts a text and the focus into the field, so a screen
 * reader reads it.
 */
export function StorySuggestions(props: SuggestionsProps) {
  const t = useTranslations("TextSuggestions");
  const label = useTranslations("DraftEditor")("suggestion");
  const { waiting, failed, list, earlier, put } = useStorySuggestions(props);
  const lang = otherLang(props.campaign.locale, useLocale() as Locale);

  function push(text: string) {
    put(text);
    document.getElementById("nc-story")?.focus();
  }

  return (
    <section className="text-suggestions" aria-labelledby="text-suggestions-title">
      <KeepPlace>
        <h3 id="text-suggestions-title">
          {t("title")} <span className="demo-label">{label}</span>
        </h3>
        <SuggestionsAnnounce list={list} lang={lang} />
        {waiting && <p>{t("waiting")}</p>}
        {failed && <p>{t("failed")}</p>}
        <ul>
          {list.map((text, index) => (
            <SuggestionItem
              key={text}
              id={`text-suggestion-${index}`}
              text={text}
              lang={lang}
              source={text === props.ai.story ? "ai" : "template"}
              onUse={() => push(text)}
              disabled={props.disabled}
            />
          ))}
        </ul>
        {earlier && (
          <Button variant="secondary" onClick={() => push(earlier)} disabled={props.disabled}>
            {t("back")}
          </Button>
        )}
      </KeepPlace>
    </section>
  );
}
