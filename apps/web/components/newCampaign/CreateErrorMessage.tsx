import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { CreateError } from "../../lib/createDraft";
import { OwnErrorMessage } from "../draftEditor/OwnErrorMessage";

/** Why Continue of step 2 did not make the draft. The input stays. */
export function CreateErrorMessage({ error }: { error: CreateError }) {
  const t = useTranslations("NewCampaign");
  if (error !== "storage") return <OwnErrorMessage error={error} />;
  return <StatusMessage tone="danger" title={t("storageError")} className="donate-error" />;
}
