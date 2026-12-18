import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

/** The end of Discover, on near-black: one headline and one button that goes back to the campaign list. */
export function ClosingChapter() {
  const t = useTranslations("Discover");
  return (
    <section className="pk-dark discover-section discover-closing">
      <div className="discover-inner">
        <h2 className="discover-headline">
          {t.rich("closingTitle", { accent: (chunks) => <span className="discover-accent">{chunks}</span> })}
        </h2>
        <Link href="/#campaigns" className="pk-button pk-button--primary discover-action">
          {t("closingLink")}
        </Link>
      </div>
    </section>
  );
}
