import { useTranslations } from "next-intl";

/**
 * The polite live region of the text suggestions. It is always on the page, and a screen reader reads its two hidden lines
 * together: what the texts are for, and the texts in their own language.
 */
export function SuggestionsAnnounce({ list, lang }: { list: string[]; lang?: string }) {
  const t = useTranslations("TextSuggestions");
  return (
    <div aria-live="polite" aria-atomic="true">
      <p className="pk-visually-hidden">{list.length > 0 && t("announce")}</p>{" "}
      <p className="pk-visually-hidden" lang={lang}>
        {list.join(" ")}
      </p>
    </div>
  );
}
