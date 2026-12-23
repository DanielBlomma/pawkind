import { useLocale, useTranslations } from "next-intl";

type Text = "Moderation.loadError" | "Moderation.historyError" | "Provenance.loadError" | "Donor.loadError";

/** The error state when the API does not answer: a status text and Try again, a full page load (like Discover). */
export function LoadError({ text, href }: { text: Text; href: string }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <>
      <p role="status" className="browse-count">
        {t(text)}
      </p>
      <p>
        <a href={`/${locale}${href}`} className="pk-button pk-button--secondary">
          {t("Browse.tryAgain")}
        </a>
      </p>
    </>
  );
}
