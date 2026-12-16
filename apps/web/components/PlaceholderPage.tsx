import { useTranslations } from "next-intl";

/** A page that a later task builds. It shows its name and a short text. */
export function PlaceholderPage({ page }: { page: "shelters" | "sponsors" | "settings" }) {
  const t = useTranslations();
  return (
    <>
      <h1>{t(`Nav.${page}`)}</h1>
      <p>{t("Placeholder.text")}</p>
    </>
  );
}
