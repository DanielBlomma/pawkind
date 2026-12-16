import { setRequestLocale } from "next-intl/server";

import { PlaceholderPage } from "../../../components/PlaceholderPage";
import { pageMetadata } from "../../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "settings");
}

export default async function SettingsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PlaceholderPage page="settings" />;
}
