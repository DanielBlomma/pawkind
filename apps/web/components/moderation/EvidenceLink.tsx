import { useTranslations } from "next-intl";

import type { Evidence } from "../../lib/moderation";
import { itemName } from "./itemName";

/** id, name: of the campaign. lang: the language of the name when the page has another one (#3389). */
type Props = { id: string; name: string; lang?: string; file: Evidence };

/**
 * The link to the stored evidence file (B-156). Its address has only the campaign id, never the file name of the
 * shelter. The browser downloads the file, so the queue stays open, also after an error answer.
 */
export function EvidenceLink({ id, name, lang, file }: Props) {
  const t = useTranslations("Moderation");
  if (!file.has_file) return <p>{t("evidenceMissing")}</p>;
  const type = file.content_type.split("/")[1].toUpperCase();
  return (
    <p>
      <a href={`/api/moderation/campaigns/${encodeURIComponent(id)}/evidence`} download className="pk-link draft-link">
        {t.rich("evidenceLink", { ...itemName(name, lang), type })}
      </a>
    </p>
  );
}
