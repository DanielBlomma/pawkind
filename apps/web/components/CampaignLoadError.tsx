import { useTranslations } from "next-intl";

/** The campaign page and its steps when the API does not answer (GOV.UK "problem with the service" pattern), with a link to try again. */
export function CampaignLoadError() {
  const t = useTranslations("Campaign");
  return (
    <>
      <h1>{t("loadErrorTitle")}</h1>
      <p>{t("loadErrorText")}</p>
      <p>
        {/* The empty href loads the address of this page again, with its query (amount, key, reference). A client
            navigation to the same page keeps the title of the error (SCREEN, plan-b20). */}
        <a href="" className="pk-link campaign-text-link">
          {t("tryAgain")}
        </a>
      </p>
    </>
  );
}
