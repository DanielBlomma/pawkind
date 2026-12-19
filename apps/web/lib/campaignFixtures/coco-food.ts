import type { CampaignFixture } from "../campaignTypes";
import { shelterRecords } from "./sources";

export const cocoFood: CampaignFixture = {
  id: "coco-food",
  animalId: "coco",
  shelterId: "island-animal-rescue",
  name: { en: "Fresh food for Coco", ms: "Makanan segar untuk Coco" },
  purpose: {
    en: "Pays for gentle fresh food for Coco's sensitive stomach for three months.",
    ms: "Membayar makanan segar yang lembut untuk perut Coco yang sensitif selama tiga bulan.",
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
    en: "Coco is an older dog. Her old owner could not keep her. Her stomach is sensitive, so she needs gentle fresh food each day.",
    ms: "Coco ialah seekor anjing tua. Pemilik lamanya tidak dapat menjaganya. Perutnya sensitif, jadi dia memerlukan makanan segar yang lembut setiap hari.",
  },
  updates: [
    { date: "2026-12-08", text: { en: "The target is complete. Thank you. The shelter bought Coco's food for three months.", ms: "Sasaran sudah dicapai. Terima kasih. Pusat perlindungan membeli makanan Coco untuk tiga bulan." } },
  ],
};
