import { setRequestLocale } from "next-intl/server";

import { BrowsePage } from "../../components/BrowsePage";
import { DemoPage } from "../../components/DemoPage";
import { pageMetadata } from "../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "discover");
}

export default async function LocalePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <BrowsePage />
      <DemoPage />
    </>
  );
}
