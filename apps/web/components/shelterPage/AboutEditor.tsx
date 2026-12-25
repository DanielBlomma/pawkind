"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import type { Locale } from "../../i18n/routing";
import type { EditorPage, Update } from "../../lib/shelterPage/editorPage";
import { savedAbout } from "../../lib/shelterPage/savedTexts";
import type { PageStore } from "../../lib/shelterPage/store";
import { textLimits } from "../../lib/shelterPage/types";
import { useFieldSaver } from "../../lib/shelterPage/useFieldSaver";
import { EditStatus } from "./EditStatus";

type Props = { page: Pick<EditorPage, "about" | "about_locale">; store: PageStore; update: Update };

/**
 * The about text in place. It saves when it loses the focus and the text changed. The spell check uses the language
 * of the text, else of the page (B-148).
 */
export function AboutEditor({ page, store, update }: Props) {
  const t = useTranslations("ShelterEdit");
  const pageLocale = useLocale() as Locale;
  const [text, setText] = useState(page.about ?? "");
  const { status, save } = useFieldSaver(
    page.about ?? "",
    (a, b) => a.trim() === b.trim(),
    (value) => store.about(value),
    (value) => update(savedAbout(value, pageLocale)),
  );
  return (
    <div className="edit-about">
      <textarea
        className="pk-edit shelter-about"
        rows={4}
        spellCheck
        lang={page.about_locale ?? pageLocale}
        aria-label={t("about")}
        placeholder={t("aboutPlaceholder")}
        aria-describedby="edit-about-limit edit-about-status"
        maxLength={textLimits.about}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => save(text)}
      />
      <p id="edit-about-limit" className="edit-limit">
        {t("limit", { max: textLimits.about })}
      </p>
      <EditStatus id="edit-about-status" status={status} />
    </div>
  );
}
