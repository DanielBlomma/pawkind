import { useTranslations } from "next-intl";

/** The end of Discover, on near-black: one headline and one button that goes back to the campaign list. */
export function ClosingChapter() {
  const t = useTranslations("Discover");
  return (
    <section className="pk-dark discover-section discover-closing">
      <div className="discover-inner">
        <h2 className="discover-headline">
          {t.rich("closingTitle", { accent: (chunks) => <span className="discover-accent">{chunks}</span> })}
        </h2>
        {/* A plain link to the list on the same page, so the next Tab goes into the list. */}
        <a href="#campaigns" className="pk-button pk-button--primary discover-action">
          {t("closingLink")}
        </a>
      </div>
    </section>
  );
}
