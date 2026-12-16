import { Card, StatusMessage } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import { DonationForm } from "./DonationForm";

/** The Discover page for now: the demo of the design system and the locales. All text comes from the message files. */
export function DemoPage() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  return (
    <>
      <h1>{t("Demo.title")}</h1>
      <p>{t("Demo.intro")}</p>
      <StatusMessage tone="info" title={t("Demo.noticeTitle")}>
        <p>{t("Demo.noticeText")}</p>
      </StatusMessage>
      <Card className="demo-story">
        <p className="demo-label">{t("Demo.demoLabel")}</p>
        <h2>{t("Demo.storyTitle")}</h2>
        <p>{t("Demo.storyText")}</p>
        <ul>
          <li>{t("Demo.target", { amount: formatMoney(500, locale) })}</li>
          <li>{t("Demo.raised", { amount: formatMoney(120, locale) })}</li>
        </ul>
        <DonationForm />
      </Card>
    </>
  );
}
