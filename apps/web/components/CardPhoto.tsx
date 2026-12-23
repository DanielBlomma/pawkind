import { useTranslations } from "next-intl";
import Image from "next/image";

type Props = { image: string; labelId?: string; demo?: boolean };

/**
 * The photo area at the top of a campaign card, as on a Discover card (B-78): the picture, then the Demo label of a demo
 * drawing (demo). The picture is decorative, because the text of the card gives the animal (#2192). labelId: the id of
 * the label.
 */
export function CardPhoto({ image, labelId, demo = true }: Props) {
  const t = useTranslations("Browse");
  return (
    <div className="card-photo">
      <Image className="browse-image" src={image} alt="" width={160} height={90} unoptimized />
      {demo && (
        <div className="card-labels">
          <p className="demo-label" id={labelId}>
            {t("demoLabel")}
          </p>
        </div>
      )}
    </div>
  );
}
