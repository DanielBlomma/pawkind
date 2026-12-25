import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { hintOf, type DemoStatus, type Review } from "../../lib/demo/demoTypes";
import { otherLang } from "../../lib/otherLang";

type Props = { status: DemoStatus; item: Partial<Review> };

/** The status of a demo item as text, never by colour alone (#2126), and the reason of the moderator when rejected. */
export function DemoStatusText({ status, item }: Props) {
  const t = useTranslations("Shelter");
  const page = useLocale() as Locale;
  return (
    <>
      <p className="shelter-status">{t(`status.${status}`)}</p>
      <p>{t(`statusHint.${hintOf(status)}`)}</p>
      {status === "rejected" && item.reason ? (
        <p className="demo-reason">
          {t("reasonLabel")} <span lang={otherLang(item.reasonLocale, page)}>{item.reason}</span>
        </p>
      ) : null}
    </>
  );
}
