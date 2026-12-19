import { useLocale, useTranslations } from "next-intl";

type Message = "Shelter.donationsError" | "Shelter.campaignsError" | "OwnCampaign.loadError";

/**
 * A shelter page when the API does not answer: the status text and Try again, like the error of Discover. Try again is
 * a full page load, so it also works before hydration.
 */
export function DonationsError({ href, message = "Shelter.donationsError" }: { href: string; message?: Message }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <>
      <p role="status" className="browse-count">
        {t(message)}
      </p>
      <p>
        <a href={`/${locale}${href}`} className="pk-button pk-button--secondary">
          {t("Browse.tryAgain")}
        </a>
      </p>
    </>
  );
}
