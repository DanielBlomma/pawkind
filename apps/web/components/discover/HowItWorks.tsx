import { useTranslations } from "next-intl";

const steps = ["step1", "step2", "step3"] as const;

/** Chapter 03 of Discover, ported from the artifact: the three steps from a need to a happy ending. */
export function HowItWorks() {
  const t = useTranslations("Discover");
  return (
    <section id="how" className="pk-dark discover-how">
      <div className="how-inner">
        <p className="how-chapter">{t("howChapter")}</p>
        <h2 className="how-title">{t("howTitle")}</h2>
        <ol className="how-steps">
          {steps.map((step, index) => (
            <li key={step}>
              {/* The big number is decoration: the list gives the sequence. */}
              <span className="how-number" aria-hidden="true">
                {`0${index + 1}`}
              </span>
              <h3>{t(`${step}Title`)}</h3>
              <p>{t(`${step}Text`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
