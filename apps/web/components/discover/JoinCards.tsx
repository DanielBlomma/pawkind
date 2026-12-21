import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

const cards = [
  { key: "shelters", href: "/shelters/new" },
  { key: "sponsors", href: "/sponsors" },
] as const;

/** The card for shelters and the card for sponsors of Discover, ported from the artifact. */
export function JoinCards() {
  const t = useTranslations("Discover");
  return (
    <section className="pk-dark discover-join">
      <div className="join-inner">
        {cards.map(({ key, href }) => (
          <div key={key} className={`join-card join-card--${key}`}>
            <p className="join-label">{t(`${key}Label`)}</p>
            <h3>{t(`${key}Title`)}</h3>
            <p className="join-text">{t(`${key}Text`)}</p>
            <Link href={href} className="join-action">
              {t(`${key}Link`)}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
