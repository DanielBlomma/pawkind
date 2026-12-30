import { useTranslations } from "next-intl";

import { photoSrc } from "../../lib/shelterPage/photoSrc";
import { isDemoPhoto } from "./PagePhoto";

/**
 * The shelter photo behind the hero text. It is a decoration (a CSS image, as the Discover hero), so the text on it
 * does not count as text on an image. A demo photo has the Demo label (#2127).
 */
export function HeroPhoto({ photo }: { photo: string | null }) {
  const t = useTranslations("ShelterPage");
  const style = photo ? { backgroundImage: `url(${JSON.stringify(photoSrc(photo))})` } : undefined;
  return (
    <div className="shelter-hero-photo" style={style}>
      {photo && isDemoPhoto(photo) && <p className="demo-tag shelter-photo-demo">{t("demoLabel")}</p>}
    </div>
  );
}
