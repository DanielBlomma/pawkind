import { useTranslations } from "next-intl";
import Image from "next/image";

import type { NewCampaign } from "../../lib/newCampaignStore";
import { photoTips } from "../../lib/photoTips";

/** Photo advice: fixed coaching tips with the label Suggestion. No score, and it never blocks Publish (#2131). */
export function PhotoTips({ campaign }: { campaign: NewCampaign }) {
  const t = useTranslations("DraftEditor");
  const alt = useTranslations("NewCampaign")("photoAlt", { animal: campaign.animalName });
  return (
    <section className="draft-tips" aria-labelledby="draft-tips-title">
      <h2 id="draft-tips-title">
        {t("tipsTitle")} <span className="demo-label">{t("suggestion")}</span>
      </h2>
      <Image className="new-campaign-photo" src={campaign.photo} alt={alt} width={640} height={480} unoptimized />
      <p>{t("tipsIntro")}</p>
      <ul>
        {photoTips.map((tip) => (
          <li key={tip}>{t(`tips.${tip}`)}</li>
        ))}
      </ul>
    </section>
  );
}
