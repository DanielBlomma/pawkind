import { useTranslations } from "next-intl";
import Image from "next/image";

/**
 * The photo area at the top of a sponsor campaign card, as on a Discover card (B-78): the demo drawing, then the Demo
 * label. The drawing is decorative, because the text of the card gives the animal (#2192). labelId: the id of the label.
 */
export function SponsorCardPhoto({ image, labelId }: { image: string; labelId?: string }) {
  const t = useTranslations("Browse");
  return (
    <div className="card-photo">
      <Image className="browse-image" src={image} alt="" width={160} height={90} unoptimized />
      <div className="card-labels">
        <p className="demo-label" id={labelId}>
          {t("demoLabel")}
        </p>
      </div>
    </div>
  );
}
