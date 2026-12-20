import "@pawkind/design-system/styles.css";
import "../fonts/fonts.css";
import "./shell.css";
import "./header.css";
import "./footer.css";
import "./browse.css";
import "./campaign.css";
import "./demo.css";
import "./discover.css";
import "./discoverParts.css";
import "./donate.css";
import "./sponsors.css";
import "./settings.css";
import "./shelters.css";
import "./moderation.css";

import { themeCss } from "@pawkind/design-system";
import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "../../components/AppShell";
import { VisitEvents } from "../../components/VisitEvents";
import { routing } from "../../i18n/routing";
import { settingsScript } from "../../lib/settings";

interface Props {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("title") };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  return (
    // The settings script sets data attributes before React loads, so React must not warn about them.
    <html lang={locale} suppressHydrationWarning>
      <head>
        <style>{themeCss()}</style>
        <script dangerouslySetInnerHTML={{ __html: settingsScript }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <AppShell>{children}</AppShell>
          <VisitEvents />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
