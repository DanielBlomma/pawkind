import { useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { useDashboard } from "../DashboardContext";

const other = { en: "ms", ms: "en" } as const;

/**
 * The intro of the editor. In the own editor (an API campaign), the moderator approves the campaign. A shelter that
 * waits for review reads that it can publish after the approval. An API campaign gives the language of its story, and
 * the automatic translation after the send (B-66, #3242).
 */
export function EditIntro({ language }: { language?: Locale }) {
  const t = useTranslations();
  const { review } = useDashboard();
  return (
    <>
      <p>{t(language ? "DraftEditor.editIntroOwn" : "DraftEditor.editIntro")}</p>
      {review?.shelter_status === "waiting_for_review" && <p>{t("DraftEditor.publishAfterApproval")}</p>}
      {language && (
        <p className="draft-language">
          {t("DraftEditor.languageHint", { language: t(`Languages.${language}`), other: t(`Languages.${other[language]}`) })}
        </p>
      )}
    </>
  );
}
