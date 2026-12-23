import { useTranslations } from "next-intl";

const sections = ["nav", "language", "theme", "settings", "money"] as const;

/** Short plain-language help. All text comes from the message files. */
export function HelpPage() {
  const t = useTranslations("Help");
  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("intro")}</p>
      {sections.map((section) => (
        <div key={section} className="pk-card">
          <h2>{t(`${section}Title`)}</h2>
          <p>{t(`${section}Text`)}</p>
        </div>
      ))}
    </>
  );
}
