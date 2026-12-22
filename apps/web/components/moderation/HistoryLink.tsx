import { useTranslations } from "next-intl";
import { useContext } from "react";

import { Link } from "../../i18n/navigation";
import type { Kind } from "../../lib/moderation";
import { QueueDemo } from "./queueDemo";

/** A link to the audit history of a shelter or a campaign. */
type Props = { kind: Kind; id: string; name: string; text?: "historyLink" | "shelterHistoryLink" };

export function HistoryLink({ kind, id, name, text = "historyLink" }: Props) {
  const t = useTranslations("Moderation");
  if (useContext(QueueDemo)) return null;
  return (
    <p>
      <Link href={`/moderation/${kind}s/${encodeURIComponent(id)}`} className="pk-link draft-link">
        {t(text, { name })}
      </Link>
    </p>
  );
}
