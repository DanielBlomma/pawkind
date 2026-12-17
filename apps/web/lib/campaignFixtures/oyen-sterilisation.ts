import type { CampaignFixture } from "../campaignTypes";
import { vetEstimate } from "./sources";

export const oyenSterilisation: CampaignFixture = {
  id: "oyen-sterilisation",
  animalId: "oyen",
  shelterId: "selangor-stray-care",
  name: { en: "Sterilisation for Oyen", ms: "Pemandulan untuk Oyen" },
  purpose: {
    en: "Pays for Oyen's sterilisation and the medicine after the operation.",
    ms: "Membayar pemandulan Oyen dan ubat selepas pembedahan.",
  },
  cause: "sterilisation",
  verification: vetEstimate,
  target: 250,
  donations: [
    { date: "2026-12-10", amount: 25 },
    { date: "2026-12-09", amount: 50 },
  ],
  story: {
    en: "Oyen is an orange cat. He lives at the shelter and is ready for sterilisation.",
    ms: "Oyen ialah seekor kucing oren. Dia tinggal di pusat perlindungan dan sedia untuk dimandulkan.",
  },
  updates: [
    { date: "2026-12-09", text: { en: "The vet did the check before the operation.", ms: "Doktor veterinar membuat pemeriksaan sebelum pembedahan." } },
  ],
};
