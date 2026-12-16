import { Card, StatusMessage } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import { DonationForm } from "./DonationForm";

/** The demo of the simulated donation, below the browse list on the Discover page. All text comes from the message files. */
export function DemoPage() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  return (
    <section className="demo-section">
      <h2>{t("Demo.title")}</h2>
      <p>{t("Demo.intro")}</p>
      <StatusMessage tone="info" title={t("Demo.noticeTitle")}>
        <p>{t("Demo.noticeText")}</p>
      </StatusMessage>
      <Card className="demo-story">
        <p className="demo-label">{t("Demo.demoLabel")}</p>
        <h3>{t("Demo.storyTitle")}</h3>
        <p>{t("Demo.storyText")}</p>
        <ul>
          <li>{t("Demo.target", { amount: formatMoney(500, locale) })}</li>
          <li>{t("Demo.raised", { amount: formatMoney(120, locale) })}</li>
        </ul>
        <DonationForm />
      </Card>
    </section>
  );
}
