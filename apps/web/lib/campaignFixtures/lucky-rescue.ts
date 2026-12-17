import type { CampaignFixture } from "../campaignTypes";

export const luckyRescue: CampaignFixture = {
  id: "lucky-rescue",
  animalId: "lucky",
  shelterId: "johor-furry-friends",
  name: { en: "A safe place for Lucky", ms: "Tempat selamat untuk Lucky" },
  purpose: {
    en: "Pays for Lucky's transport from the roadside and the first month in the shelter.",
    ms: "Membayar pengangkutan Lucky dari tepi jalan dan bulan pertama di pusat perlindungan.",
  },
  cause: "rescue",
  verification: {
    en: "A rescue report with photos from the shelter team (demo)",
    ms: "Laporan penyelamatan dengan foto daripada pasukan pusat perlindungan (demo)",
  },
  target: 1200,
  donations: [
    { date: "2026-12-13", amount: 100 },
    { date: "2026-12-12", amount: 200 },
  ],
  story: {
    en: "Lucky is a young dog. The shelter team found him at the side of a road in Johor.",
    ms: "Lucky ialah seekor anjing muda. Pasukan pusat perlindungan menemuinya di tepi jalan di Johor.",
  },
  updates: [
    { date: "2026-12-11", text: { en: "Lucky is now at the shelter and eats on his own.", ms: "Lucky kini di pusat perlindungan dan makan sendiri." } },
  ],
};
