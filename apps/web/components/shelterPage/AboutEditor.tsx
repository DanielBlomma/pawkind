"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import type { Update } from "../../lib/shelterPage/editorPage";
import type { PageStore } from "../../lib/shelterPage/store";
import { textLimits } from "../../lib/shelterPage/types";
import { useSaveStatus } from "../../lib/shelterPage/useSaveStatus";
import { EditStatus } from "./EditStatus";

type Props = { about: string | null; store: PageStore; update: Update };

/** The about text in place. It saves when it loses the focus and the text changed. */
export function AboutEditor({ about, store, update }: Props) {
  const t = useTranslations("ShelterEdit");
  const [text, setText] = useState(about ?? "");
  const { status, run } = useSaveStatus();
  const save = () => {
    if (text.trim() === (about ?? "")) return;
    void run(store.about(text), (value) => update((page) => ({ ...page, about: value })));
  };
  return (
    <div className="edit-about">
      <textarea
        className="pk-edit shelter-about"
        rows={4}
        aria-label={t("about")}
        placeholder={t("aboutPlaceholder")}
        aria-describedby="edit-about-limit edit-about-status"
        maxLength={textLimits.about}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={save}
      />
      <p id="edit-about-limit" className="edit-limit">
        {t("limit", { max: textLimits.about })}
      </p>
      <EditStatus id="edit-about-status" status={status} />
    </div>
  );
}
