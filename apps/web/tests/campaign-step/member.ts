/** A campaign of a member as GET /campaigns/{id} gives it: the fixtures do not know it. The text has no translation. */
export const member = {
  id: "kiki-campaign-1a2b3c4d",
  name: { en: "Help Kiki see", ms: "Help Kiki see" },
  purpose: { en: "Eye surgery", ms: "Eye surgery" },
  cause: "medical",
  target: 300,
  raised: 0,
  verified: false,
  original_locale: "en",
  translated: false,
  verification: { en: "Approved.", ms: "Diluluskan." },
  story: { en: "Kiki is a cat.", ms: "Kiki is a cat." },
  updates: [],
  animal: { id: "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80", name: "Kiki", species: "cat", image: "/demo/cat.svg" },
  shelter: { id: "happy-tails", name: "Happy Tails", location: "sabah" },
};
