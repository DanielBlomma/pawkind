import type { MyAnimals } from "../../lib/myAnimals";

const same = (text: string) => ({ en: text, ms: text });
const update = { date: "2026-12-12", text: same("Kiki sudah sihat."), locale: "ms" as const };
const card = { animal: { name: "Kiki" }, followed: false, newest_update: null };

/** Campaigns as the API gives them: a text with no translation is the same in en and ms. */
const campaigns = [
  { ...card, id: "demo", name: { en: "Demo en", ms: "Demo ms" }, original_locale: null, translated: false },
  { ...card, id: "en-only", name: same("Only en"), original_locale: "en" as const, translated: false, newest_update: update },
  { ...card, id: "ms-only", name: same("Only ms"), original_locale: "ms" as const, translated: false },
  { ...card, id: "en-ready", name: { en: "From en, en", ms: "From en, ms" }, original_locale: "en" as const, translated: true },
  { ...card, id: "ms-ready", name: { en: "From ms, en", ms: "From ms, ms" }, original_locale: "ms" as const, translated: true },
];

const donation = (campaign_id: string, campaign_name: { en: string; ms: string }) => ({
  reference: `r-${campaign_id}`,
  campaign_id,
  campaign_name,
  amount: 20,
  created_at: "2026-12-21T17:00:00Z",
});

/** One donation to each campaign in the opposite sequence, and one to a campaign that a moderator rejected later. */
export const langData: MyAnimals = {
  campaigns,
  donations: [donation("rejected", same("Rejected")), ...campaigns.map(({ id, name }) => donation(id, name)).reverse()],
};
