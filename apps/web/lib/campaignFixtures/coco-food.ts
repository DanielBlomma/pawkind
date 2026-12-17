import type { CampaignFixture } from "../campaignTypes";
import { shelterRecords } from "./sources";

export const cocoFood: CampaignFixture = {
  id: "coco-food",
  animalId: "coco",
  shelterId: "island-animal-rescue",
  name: { en: "Fresh food for Coco", ms: "Makanan segar untuk Coco" },
  purpose: {
    en: "Pays for hay and fresh vegetables for Coco for three months.",
    ms: "Membayar rumput kering dan sayur segar untuk Coco selama tiga bulan.",
  },
  cause: "food",
  verification: shelterRecords,
  target: 400,
  donations: [
    { date: "2026-12-07", amount: 150 },
    { date: "2026-12-04", amount: 100 },
    { date: "2026-12-01", amount: 150 },
  ],
  story: {
    en: "Coco is a rabbit. Her old owner could not keep her. She needs fresh hay and vegetables each day.",
    ms: "Coco ialah seekor arnab. Pemilik lamanya tidak dapat menjaganya. Dia memerlukan rumput kering dan sayur segar setiap hari.",
  },
  updates: [
    { date: "2026-12-08", text: { en: "The target is complete. Thank you. The shelter bought the hay for three months.", ms: "Sasaran sudah dicapai. Terima kasih. Pusat perlindungan membeli rumput kering untuk tiga bulan." } },
  ],
};
