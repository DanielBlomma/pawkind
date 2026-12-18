import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";

/** The campaign page when the API does not answer (GOV.UK "problem with the service" pattern), with a link to try again. */
export function CampaignLoadError({ id }: { id: string }) {
  const t = useTranslations("Campaign");
  return (
    <>
      <h1>{t("loadErrorTitle")}</h1>
      <p>{t("loadErrorText")}</p>
      <p>
        <Link href={`/campaigns/${encodeURIComponent(id)}`} className="pk-link campaign-text-link">
          {t("tryAgain")}
        </Link>
      </p>
    </>
  );
}
