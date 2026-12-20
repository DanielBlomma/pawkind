import { setRequestLocale } from "next-intl/server";

import { ExtraHelpHelp } from "../../../components/ExtraHelpHelp";
import { HelpPage } from "../../../components/HelpPage";
import { pageMetadata } from "../../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "help");
}

export default async function Help({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <HelpPage />
      <ExtraHelpHelp />
    </>
  );
}
