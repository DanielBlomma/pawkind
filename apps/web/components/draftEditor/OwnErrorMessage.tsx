import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { Needed, OwnError } from "../../lib/ownCampaign";

type Props = { error: OwnError; missing?: Needed[] };

/**
 * The error of a save or a send in the API (B-22). "stale" is a warning: the page shows the newest revision. A refused
 * send gives each missing part as text (B-66), and the campaign stays a draft.
 */
export function OwnErrorMessage({ error, missing = [] }: Props) {
  const t = useTranslations("OwnCampaign");
  return (
    <StatusMessage tone={error === "stale" ? "warning" : "danger"} title={t(error)} className="donate-error">
      {missing.length > 0 && (
        <ul>
          {missing.map((part) => (
            <li key={part}>{t(`missing.${part}`)}</li>
          ))}
        </ul>
      )}
    </StatusMessage>
  );
}
