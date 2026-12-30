import { useTranslations } from "next-intl";
import Image from "next/image";

import { photoSrc } from "../../lib/shelterPage/photoSrc";

/** A demo photo is a file of the web app (#2127, #3248). */
export const isDemoPhoto = (photo: string) => photo.startsWith("/photos/");

/**
 * A photo of the page: the shelter photo or the photo of a person, with the Demo label on a demo photo. The parent
 * gives the size. The photo is unoptimized, because it comes from the API through the forward route.
 */
export function PagePhoto({ photo, name, demo = false }: { photo: string; name: string; demo?: boolean }) {
  const t = useTranslations("ShelterPage");
  return (
    <>
      <Image className="shelter-photo-image" src={photoSrc(photo)} alt={t("photoAlt", { name })} fill unoptimized />
      {(demo || isDemoPhoto(photo)) && <p className="demo-tag shelter-photo-demo">{t("demoLabel")}</p>}
    </>
  );
}
