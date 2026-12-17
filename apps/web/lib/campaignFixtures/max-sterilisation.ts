import type { CampaignFixture } from "../campaignTypes";
import { vetEstimate } from "./sources";

export const maxSterilisation: CampaignFixture = {
  id: "max-sterilisation",
  animalId: "max",
  shelterId: "paws-haven-kl",
  name: { en: "Sterilisation for Max", ms: "Pemandulan untuk Max" },
  purpose: {
    en: "Pays for Max's sterilisation, so that he is ready for adoption.",
    ms: "Membayar pemandulan Max, supaya dia sedia untuk diambil sebagai haiwan peliharaan.",
  },
  cause: "sterilisation",
  verification: vetEstimate,
  target: 300,
  donations: [
    { date: "2026-12-11", amount: 100 },
    { date: "2026-12-09", amount: 60 },
    { date: "2026-12-08", amount: 50 },
  ],
  story: {
    en: "Max is a calm adult dog. After his sterilisation, he can go to a new home.",
    ms: "Max ialah seekor anjing dewasa yang tenang. Selepas dimandulkan, dia boleh pergi ke rumah baharu.",
  },
  updates: [
    { date: "2026-12-07", text: { en: "A family wants to meet Max after the operation.", ms: "Sebuah keluarga mahu berjumpa Max selepas pembedahan." } },
  ],
};
