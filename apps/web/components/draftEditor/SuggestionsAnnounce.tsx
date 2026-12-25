import { useTranslations } from "next-intl";

/**
 * The polite live region of the text suggestions. It is always on the page, and gives the texts as one text. The inner text
 * is hidden too, so that no hidden box is wider than the page.
 */
export function SuggestionsAnnounce({ list, lang }: { list: string[]; lang?: string }) {
  const t = useTranslations("TextSuggestions");
  return (
    <p aria-live="polite" aria-atomic="true" className="pk-visually-hidden">
      {list.length > 0 && t("announce")}{" "}
      <span lang={lang} className="pk-visually-hidden">
        {list.join(" ")}
      </span>
    </p>
  );
}
