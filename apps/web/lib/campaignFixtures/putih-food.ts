import type { CampaignFixture } from "../campaignTypes";
import { shelterRecords } from "./sources";

export const putihFood: CampaignFixture = {
  id: "putih-food",
  animalId: "putih",
  shelterId: "paws-haven-kl",
  name: { en: "Food and bedding for Putih", ms: "Makanan dan alas tidur untuk Putih" },
  purpose: {
    en: "Pays for Putih's food and clean bedding for two months.",
    ms: "Membayar makanan dan alas tidur bersih Putih selama dua bulan.",
  },
  cause: "food",
  verification: shelterRecords,
  target: 600,
  donations: [],
  story: {
    en: "Putih is a white rabbit. She came to the shelter with two other rabbits.",
    ms: "Putih ialah seekor arnab putih. Dia datang ke pusat perlindungan bersama dua ekor arnab lain.",
  },
  updates: [],
};
