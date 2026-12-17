import type { CampaignFixture } from "../campaignTypes";
import { vetEstimate } from "./sources";

export const miloVaccines: CampaignFixture = {
  id: "milo-vaccines",
  animalId: "milo",
  shelterId: "paws-haven-kl",
  name: { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" },
  purpose: {
    en: "Pays for Milo's first two vaccines and a health check.",
    ms: "Membayar dua vaksin pertama dan pemeriksaan kesihatan untuk Milo.",
  },
  cause: "medical",
  verification: vetEstimate,
  target: 500,
  donations: [
    { date: "2026-12-12", amount: 50 },
    { date: "2026-12-08", amount: 20 },
    { date: "2026-12-06", amount: 50 },
  ],
  story: {
    en: "Milo is a young cat. A volunteer found him alone near a market in Kuala Lumpur. He is friendly and he eats well.",
    ms: "Milo ialah seekor kucing muda. Seorang sukarelawan menemuinya bersendirian dekat sebuah pasar di Kuala Lumpur. Dia mesra dan makan dengan baik.",
  },
  updates: [
    { date: "2026-12-12", text: { en: "The vet did the health check. Milo is ready for his first vaccine.", ms: "Doktor veterinar membuat pemeriksaan kesihatan. Milo sedia untuk vaksin pertamanya." } },
    { date: "2026-12-05", text: { en: "Milo arrived at the shelter and is in a quiet room.", ms: "Milo tiba di pusat perlindungan dan berada di bilik yang tenang." } },
  ],
};
