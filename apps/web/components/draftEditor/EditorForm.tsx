import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { Locale } from "../../i18n/routing";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import type { Errors } from "../newCampaign/types";
import { DraftField } from "./DraftField";
import { EditIntro } from "./EditIntro";
import { LivePreview } from "./LivePreview";
import type { SaveStatus } from "./saveStatus";
import { StatusText } from "./StatusText";
import type { DraftText } from "./useDraftText";

interface Props {
  campaign: EditorCampaign;
  text: DraftText;
  errors: Errors;
  /** The status of the automatic save. */
  status: SaveStatus | null;
  disabled: boolean;
  /** The language of an API campaign, for the hint about the translation. */
  language?: Locale;
  place?: string;
  /** The last fields and the buttons. */
  children: ReactNode;
}

/** The text fields and the live preview: next to each other on a wide screen, else the preview is under the form. */
export function EditorForm({ campaign, text, errors, status, disabled, language, place, children }: Props) {
  const t = useTranslations("DraftEditor");
  return (
    <div className="campaign-editor">
      <form onSubmit={(event) => event.preventDefault()} noValidate className="pk-card">
        <EditIntro language={language} />
        <h2>
          {t("textTitle")} <span className="demo-label">{t("suggestion")}</span>
        </h2>
        {text.draft.map(({ part, sources }) => (
          <DraftField
            key={part}
            name={part}
            value={text.parts[part]}
            onChange={(value) => text.setPart(part, value)}
            error={errors[part]}
            sources={sources}
            campaign={campaign}
            disabled={disabled}
          />
        ))}
        <StatusText status={status} />
        {children}
      </form>
      <LivePreview campaign={campaign} parts={text.saved} place={place} />
    </div>
  );
}
