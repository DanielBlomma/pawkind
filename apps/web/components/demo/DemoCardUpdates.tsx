"use client";

import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { isDemo } from "../../lib/dashboardScope";
import { formatDate } from "../../lib/date";
import { useDemoStore } from "../../lib/demo/useDemoStore";
import { otherLang } from "../../lib/otherLang";
import { useDashboard } from "../DashboardContext";
import { DemoStatusText } from "./DemoStatusText";

/** The updates that the demo shelter sent for one campaign (id), each with its status and the reason when rejected. */
export function DemoCardUpdates({ id }: { id: string }) {
  const t = useTranslations("Shelter");
  const locale = useLocale() as Locale;
  const dashboard = useDashboard();
  const updates = useDemoStore()?.updates.filter((update) => update.campaignId === id) ?? [];
  if (!isDemo(dashboard) || updates.length === 0) return null;
  return (
    <>
      <h4>{t("updatesTitle")}</h4>
      <ul className="demo-updates">
        {updates.map((update) => (
          <li key={update.id}>
            <time dateTime={update.date}>{formatDate(update.date, locale)}</time>
            <p className="campaign-update-text" lang={otherLang(update.locale, locale)}>
              {update.text}
            </p>
            <DemoStatusText status={update.status} item={update} />
          </li>
        ))}
      </ul>
    </>
  );
}
