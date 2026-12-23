import { Page } from "@pawkind/design-system";
import { setRequestLocale } from "next-intl/server";

import { SettingsPage } from "../../../components/SettingsPage";
import { pageMetadata } from "../../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "settings");
}

export default async function Settings({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Page className="info-page">
      <SettingsPage />
    </Page>
  );
}
