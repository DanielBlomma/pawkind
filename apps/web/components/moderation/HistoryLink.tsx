import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { Kind } from "../../lib/moderation";

/** A link to the audit history of a shelter or a campaign. */
type Props = { kind: Kind; id: string; name: string; text?: "historyLink" | "shelterHistoryLink" };

export function HistoryLink({ kind, id, name, text = "historyLink" }: Props) {
  const t = useTranslations("Moderation");
  return (
    <p>
      <Link href={`/moderation/${kind}s/${encodeURIComponent(id)}`} className="pk-link draft-link">
        {t(text, { name })}
      </Link>
    </p>
  );
}
