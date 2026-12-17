import { setRequestLocale } from "next-intl/server";

import { ShelterDashboard } from "../../../components/ShelterDashboard";
import { pageMetadata } from "../../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "shelters");
}

/** "For shelters" opens the demo shelter dashboard without login (decision #2302). */
export default async function SheltersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ShelterDashboard />;
}
