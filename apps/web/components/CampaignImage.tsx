import { useTranslations } from "next-intl";
import Image from "next/image";

import { isShelterPhoto } from "../lib/apiCampaignView";
import type { PublicAnimal } from "../lib/publicCampaign";

/** The image of the campaign page. A photo of the shelter and a demo drawing each have a true alt text (B-66). */
export function CampaignImage({ animal }: { animal: PublicAnimal }) {
  const t = useTranslations("Campaign");
  const alt = isShelterPhoto(animal.image)
    ? t("photoAlt", { animal: animal.name })
    : t("imageAlt", { species: animal.species, animal: animal.name });
  return <Image className="campaign-image" src={animal.image} alt={alt} width={640} height={360} unoptimized priority />;
}
