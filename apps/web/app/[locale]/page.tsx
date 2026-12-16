import { setRequestLocale } from "next-intl/server";

import { DemoPage } from "../../components/DemoPage";

export default async function LocalePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DemoPage />;
}
