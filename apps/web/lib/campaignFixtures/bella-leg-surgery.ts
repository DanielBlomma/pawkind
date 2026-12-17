import type { CampaignFixture } from "../campaignTypes";
import { vetEstimate } from "./sources";

export const bellaLegSurgery: CampaignFixture = {
  id: "bella-leg-surgery",
  animalId: "bella",
  shelterId: "selangor-stray-care",
  name: { en: "Leg surgery for Bella", ms: "Pembedahan kaki untuk Bella" },
  purpose: {
    en: "Pays for surgery on Bella's broken back leg and four weeks of rest care.",
    ms: "Membayar pembedahan kaki belakang Bella yang patah dan empat minggu penjagaan rehat.",
  },
  cause: "medical",
  verification: vetEstimate,
  target: 3000,
  donations: [
    { date: "2026-12-14", amount: 500 },
    { date: "2026-12-11", amount: 250 },
    { date: "2026-12-09", amount: 600 },
    { date: "2026-12-05", amount: 300 },
    { date: "2026-12-03", amount: 200 },
  ],
  story: {
    en: "Bella is an adult dog. A car hit her near a road in Selangor. She walks on three legs and needs surgery.",
    ms: "Bella ialah seekor anjing dewasa. Sebuah kereta melanggarnya dekat jalan di Selangor. Dia berjalan dengan tiga kaki dan perlu dibedah.",
  },
  updates: [
    { date: "2026-12-10", text: { en: "The vet set the date for the surgery.", ms: "Doktor veterinar menetapkan tarikh pembedahan." } },
    { date: "2026-12-02", text: { en: "Bella gets medicine for the pain and rests in a cage.", ms: "Bella mendapat ubat untuk sakit dan berehat di dalam sangkar." } },
  ],
};
