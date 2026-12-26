import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

/** lang: only when it is not the language of the page. */
type Props = { id: string; text: string; lang?: string; source: "ai" | "template"; onUse: () => void; disabled: boolean };

/** One text suggestion: the text, where it comes from, and the button that uses it. */
export function SuggestionItem({ id, text, lang, source, onUse, disabled }: Props) {
  const t = useTranslations("TextSuggestions");
  return (
    <li>
      <p id={id} lang={lang}>
        {text}
      </p>
      <p className="pk-hint">{t(source)}</p>
      <Button variant="secondary" onClick={onUse} disabled={disabled} aria-describedby={id}>
        {t("use")}
      </Button>
    </li>
  );
}
