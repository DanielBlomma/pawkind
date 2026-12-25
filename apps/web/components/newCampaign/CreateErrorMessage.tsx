import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { CreateError } from "../../lib/createDraft";
import { OwnErrorMessage } from "../draftEditor/OwnErrorMessage";

/** Why Continue of step 2 did not make the draft, or did not keep its photo. The input stays. */
export function CreateErrorMessage({ error }: { error: CreateError }) {
  const t = useTranslations("NewCampaign");
  if (error === "photo" || error === "photoRefused" || error === "storage") {
    return <StatusMessage tone="danger" title={t(`${error}Error`)} className="donate-error" />;
  }
  return <OwnErrorMessage error={error} />;
}
