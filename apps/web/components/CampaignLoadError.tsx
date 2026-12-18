import { useLocale, useTranslations } from "next-intl";

/** The campaign page when the API does not answer (GOV.UK "problem with the service" pattern), with a link to try again. */
export function CampaignLoadError({ id }: { id: string }) {
  const t = useTranslations("Campaign");
  const locale = useLocale();
  return (
    <>
      <h1>{t("loadErrorTitle")}</h1>
      <p>{t("loadErrorText")}</p>
      <p>
        {/* A full page load: a client navigation to the same page keeps the title of the error (SCREEN, plan-b20). */}
        <a href={`/${locale}/campaigns/${encodeURIComponent(id)}`} className="pk-link campaign-text-link">
          {t("tryAgain")}
        </a>
      </p>
    </>
  );
}
