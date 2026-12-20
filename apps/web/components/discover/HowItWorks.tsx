import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

const steps = ["step1", "step2", "step3"] as const;

/** Chapter 04 of Discover: three steps in a list, then a card for shelters and a card for sponsors. */
export function HowItWorks() {
  const t = useTranslations();
  return (
    <section id="how" className="pk-dark discover-section">
      <div className="discover-inner">
        <p className="chapter-label">{t("Discover.howChapter")}</p>
        <h2 className="discover-title">{t("Discover.howTitle")}</h2>
        <ol className="discover-steps">
          {steps.map((step, index) => (
            <li key={step}>
              {/* The big number is decoration: the list gives the sequence. */}
              <span className="discover-step-number" aria-hidden="true">
                {`0${index + 1}`}
              </span>
              <h3>{t(`Discover.${step}Title`)}</h3>
              <p>{t(`Discover.${step}Text`)}</p>
            </li>
          ))}
        </ol>
        <div className="discover-cards">
          <div className="discover-card discover-card--shelters">
            <h3>{t("Nav.shelters")}</h3>
            <p>{t("Discover.sheltersText")}</p>
            <Link href="/shelters/new" className="pk-button pk-button--primary discover-action">
              {t("Discover.sheltersLink")}
            </Link>
          </div>
          <div className="discover-card discover-card--sponsors">
            <h3>{t("Nav.sponsors")}</h3>
            <p>{t("Discover.sponsorsText")}</p>
            <Link href="/sponsors" className="pk-button pk-button--secondary discover-action">
              {t("Discover.sponsorsLink")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
