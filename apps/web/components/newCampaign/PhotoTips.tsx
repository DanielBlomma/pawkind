import { useTranslations } from "next-intl";

import { photoTips } from "../../lib/photoTips";

/** Photo advice: fixed coaching tips with the label Suggestion. No score, and it never blocks a step (#2131). */
export function PhotoTips() {
  const t = useTranslations("PhotoTips");
  return (
    <section className="photo-tips" aria-labelledby="photo-tips-title">
      <h2 id="photo-tips-title">
        {t("title")} <span className="demo-label">{t("suggestion")}</span>
      </h2>
      <p>{t("intro")}</p>
      <ul>
        {photoTips.map((tip) => (
          <li key={tip}>{t(`tips.${tip}`)}</li>
        ))}
      </ul>
    </section>
  );
}
