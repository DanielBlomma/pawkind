import { useTranslations } from "next-intl";

import type { PersonFields } from "../../lib/shelterPage/store";
import { textLimits } from "../../lib/shelterPage/types";

type Props = {
  id: string;
  lang: string;
  fields: PersonFields;
  change: (patch: Partial<PersonFields>) => void;
  onBlur: () => void;
};

/**
 * The role, the name and the short text of a card, typed in place, with their limits (task 1 of B-75). The role and
 * the text have the spell check in their language (lang, B-148). A name is not free text (#3296).
 */
export function PersonTexts({ id, lang, fields, change, onBlur }: Props) {
  const t = useTranslations("ShelterEdit");
  const shared = { onBlur, "aria-describedby": `${id}-limits ${id}-status` };
  return (
    <>
      <input
        {...shared}
        className="pk-edit team-role"
        spellCheck
        lang={lang}
        aria-label={t("role")}
        placeholder={t("role")}
        maxLength={textLimits.role}
        value={fields.role}
        onChange={(event) => change({ role: event.target.value })}
      />
      <input
        {...shared}
        id={`${id}-name`}
        className="pk-edit team-name"
        aria-label={t("name")}
        placeholder={t("name")}
        maxLength={textLimits.name}
        value={fields.name}
        onChange={(event) => change({ name: event.target.value })}
      />
      <textarea
        {...shared}
        className="pk-edit team-text"
        spellCheck
        lang={lang}
        rows={3}
        aria-label={t("text")}
        placeholder={t("textPlaceholder")}
        maxLength={textLimits.text}
        value={fields.text}
        onChange={(event) => change({ text: event.target.value })}
      />
      <p id={`${id}-limits`} className="edit-limit">
        {t("personLimits")}
      </p>
    </>
  );
}
