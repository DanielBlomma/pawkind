import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { OwnError } from "../../lib/ownCampaign";

/** The error of a save or a publish in the API (B-22). "stale" is a warning: the page shows the newest revision. */
export function OwnErrorMessage({ error }: { error: OwnError }) {
  const t = useTranslations("OwnCampaign");
  return <StatusMessage tone={error === "stale" ? "warning" : "danger"} title={t(error)} className="donate-error" />;
}
