import { useTranslations } from "next-intl";
import Image from "next/image";

import { shareLayouts, type ShareImageSize } from "../../lib/shareImage/layouts";

type Props = { size: ShareImageSize; url: string | null | undefined; picture: string };

/** The small preview of a share image. Its box is empty while the first image is not ready, and url is null without one. */
export function ShareImagePreview({ size, url, picture }: Props) {
  const t = useTranslations("ShareKit");
  const { width, height } = shareLayouts[size];
  return (
    <div className="share-image-preview" style={{ aspectRatio: `${width} / ${height}` }}>
      {url && <Image src={url} alt={t(`image.${size}.alt`, { picture })} width={width} height={height} unoptimized />}
      {url === null && t("noPreview")}
    </div>
  );
}
