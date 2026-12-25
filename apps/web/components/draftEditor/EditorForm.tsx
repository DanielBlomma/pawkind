import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { Locale } from "../../i18n/routing";
import { DraftFields, type DraftFieldsProps } from "./DraftFields";
import { EditIntro } from "./EditIntro";
import { LivePreview } from "./LivePreview";

type Props = DraftFieldsProps & {
  /** The language of an API campaign, for the hint about the translation. */
  language?: Locale;
  place?: string;
  /** The last fields and the buttons. */
  children: ReactNode;
};

/** The text fields and the live preview: next to each other on a wide screen, else the preview is under the form. */
export function EditorForm({ language, place, children, ...fields }: Props) {
  const t = useTranslations("DraftEditor");
  return (
    <div className="campaign-editor">
      <form onSubmit={(event) => event.preventDefault()} noValidate className="pk-card">
        <EditIntro language={language} />
        <h2>
          {t("textTitle")} <span className="demo-label">{t("suggestion")}</span>
        </h2>
        <DraftFields {...fields} />
        {children}
      </form>
      <LivePreview campaign={fields.campaign} parts={fields.text.saved} place={place} />
    </div>
  );
}
