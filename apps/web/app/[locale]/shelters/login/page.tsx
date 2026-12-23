import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { LoginForm } from "../../../../components/login/LoginForm";
import { redirect } from "../../../../i18n/navigation";
import { currentAccount } from "../../../../lib/session";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Login.title")} – ${t("Metadata.title")}` };
}

/** The login of shelter staff (B-19). A logged-in account goes to its dashboard. */
export default async function LoginPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await currentAccount()) return redirect({ href: "/shelters", locale });
  return (
    <Page className="shelter-page">
      <LoginForm />
    </Page>
  );
}
