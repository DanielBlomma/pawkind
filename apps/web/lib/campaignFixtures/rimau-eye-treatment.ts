import type { CampaignFixture } from "../campaignTypes";
import { vetEstimate } from "./sources";

export const rimauEyeTreatment: CampaignFixture = {
  id: "rimau-eye-treatment",
  animalId: "rimau",
  shelterId: "island-animal-rescue",
  name: { en: "Eye treatment for Rimau", ms: "Rawatan mata untuk Rimau" },
  purpose: {
    en: "Pays for treatment of an infection in Rimau's left eye.",
    ms: "Membayar rawatan jangkitan pada mata kiri Rimau.",
  },
  cause: "medical",
  verification: vetEstimate,
  target: 1500,
  donations: [
    { date: "2026-12-14", amount: 300 },
    { date: "2026-12-12", amount: 190 },
    { date: "2026-12-09", amount: 400 },
    { date: "2026-12-07", amount: 100 },
  ],
  story: {
    en: "Rimau is a striped cat. He has an infection in his left eye.",
    ms: "Rimau ialah seekor kucing berbelang. Dia mempunyai jangkitan pada mata kirinya.",
  },
  updates: [
    { date: "2026-12-13", text: { en: "Rimau started the eye drops. The eye is less red.", ms: "Rimau mula menggunakan ubat titis mata. Matanya kurang merah." } },
    { date: "2026-12-06", text: { en: "The vet found the infection and gave a cost estimate.", ms: "Doktor veterinar menemui jangkitan dan memberi anggaran kos." } },
  ],
};
