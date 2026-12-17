/** The pages of a known campaign, with the h1 in each locale. The second path has an encoded hyphen. */
export const knownCampaignPages = [
  { path: "/campaigns/milo-vaccines", h1: { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" } },
  { path: "/campaigns/milo%2Dvaccines", h1: { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" } },
  { path: "/campaigns/milo-vaccines/donate", h1: { en: "Donate to Milo", ms: "Derma kepada Milo" } },
  { path: "/campaigns/milo-vaccines/donate/review?amount=25", h1: { en: "Check your donation", ms: "Semak derma anda" } },
  { path: "/campaigns/milo-vaccines/sponsor", h1: { en: "Sponsor Milo", ms: "Taja Milo" } },
] as const;
