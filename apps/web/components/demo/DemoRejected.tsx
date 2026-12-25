import { StatusMessage } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { Review } from "../../lib/demo/demoTypes";
import { otherLang } from "../../lib/otherLang";

/** The demo moderator rejected the campaign: the status and the reason, so the shelter can change it and send it again. */
export function DemoRejected({ reason, reasonLocale }: Pick<Review, "reasonLocale"> & { reason: string }) {
  const t = useTranslations("Shelter");
  const page = useLocale() as Locale;
  return (
    <StatusMessage tone="warning" title={t("status.rejected")}>
      <p>
        {t("reasonLabel")} <span lang={otherLang(reasonLocale, page)}>{reason}</span>
      </p>
    </StatusMessage>
  );
}
