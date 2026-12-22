import { useTranslations } from "next-intl";

/** The closing part of Discover, ported from the top of the artifact footer: one headline and one link to the list. */
export function ClosingChapter() {
  const t = useTranslations("Discover");
  return (
    <section className="pk-dark discover-closing">
      <h2 className="closing-title">
        {t.rich("closingTitle", { accent: (chunks) => <span className="closing-accent">{chunks}</span> })}
      </h2>
      {/* A plain link to the list on the same page, so the next Tab goes into the list. */}
      <a href="#campaigns" className="closing-action">
        {t("closingLink")}
      </a>
    </section>
  );
}
