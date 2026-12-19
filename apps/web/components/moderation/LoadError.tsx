import { useLocale, useTranslations } from "next-intl";

/** The error state when the API does not answer: a status text and Try again, a full page load (like Discover). */
export function LoadError({ text, href }: { text: "loadError" | "historyError"; href: string }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <>
      <p role="status" className="browse-count">
        {t(`Moderation.${text}`)}
      </p>
      <p>
        <a href={`/${locale}${href}`} className="pk-button pk-button--secondary">
          {t("Browse.tryAgain")}
        </a>
      </p>
    </>
  );
}
