"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useMemo, useSyncExternalStore } from "react";

import { parseNewCampaigns, readStoredNewCampaigns } from "../lib/newCampaignStore";

// The new campaigns change only on the page of the form, so the dashboard reads them once and does not listen.
const subscribe = () => () => {};

/** The new campaigns of this browser tab on the shelter dashboard, the newest first. Each is a Draft. */
export function NewCampaignCards() {
  const t = useTranslations();
  // The server has no sessionStorage, so it renders no new campaign. The browser then adds them.
  const stored = useSyncExternalStore(subscribe, readStoredNewCampaigns, () => null);
  const campaigns = useMemo(() => parseNewCampaigns(stored), [stored]);
  return campaigns.map((campaign) => (
    <li key={campaign.id} className="pk-card browse-card shelter-card">
      {/* The photo of the shelter. The text gives the animal name, so the photo has alt="" as on the other cards. */}
      <Image className="browse-image" src={campaign.photo} alt="" width={160} height={90} unoptimized />
      <h3 className="browse-name">{t("NewCampaign.campaignName", { animal: campaign.animalName })}</h3>
      <p>{t("Shelter.animal", { animal: campaign.animalName, species: t(`NewCampaign.species.${campaign.species}`) })}</p>
      <p className="shelter-status">{t("Shelter.status.draft")}</p>
      <p>{t("Shelter.statusHint.draft")}</p>
    </li>
  ));
}
