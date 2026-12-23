import { setRequestLocale } from "next-intl/server";

import { MyAnimalsView, type MyAnimalsState } from "../../../components/donor/MyAnimalsView";
import { redirect } from "../../../i18n/navigation";
import { fetchMyAnimals } from "../../../lib/myAnimals";
import { pageMetadata } from "../../../lib/pageTitle";
import { sessionAccount } from "../../../lib/session";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "myAnimals");
}

/**
 * "My animals" of a donor account (B-119). Without login it shows the way to the login. Shelter staff and the
 * moderator go to "For shelters", which opens their own page. Without an answer of the API, an error state.
 */
export default async function MyAnimalsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const account = await sessionAccount();
  if (account && account !== "unavailable" && account.role !== "donor") return redirect({ href: "/shelters", locale });
  let state: MyAnimalsState = account === "unavailable" ? "unavailable" : "login";
  if (account && account !== "unavailable") state = { email: account.email, data: await fetchMyAnimals() };
  return <MyAnimalsView state={state} />;
}
