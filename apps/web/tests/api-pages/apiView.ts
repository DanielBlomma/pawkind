import type { DetailView } from "../../lib/publicCampaign";

/** A campaign that only the mock API has: the fixture has no campaign with this id or these texts. */
export const apiView: DetailView = {
  campaign: {
    id: "api-only",
    name: { en: "API only campaign", ms: "Kempen API sahaja" },
    purpose: { en: "API purpose", ms: "Tujuan API" },
    cause: "rescue",
    target: 777,
    raised: 111,
    verified: true,
    verification: { en: "API verification", ms: "Pengesahan API" },
    story: { en: "API story", ms: "Kisah API" },
    updates: [{ date: "2026-12-01", text: { en: "API update", ms: "Kemas kini API" } }],
  },
  animal: { name: "Apiko", species: "rabbit", image: "/demo/rabbit.svg" },
  shelter: { id: "api-shelter", name: "API Shelter", location: "penang" },
};
