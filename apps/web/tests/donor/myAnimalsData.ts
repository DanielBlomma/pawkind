import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import type { MyAnimals } from "../../lib/myAnimals";

const update = { date: "2026-12-12", text: { en: "Milo is ready.", ms: "Milo sudah sedia." }, locale: null };
const vaccines = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

/** One followed campaign with an update, one campaign of a donation, and one donation. */
export const data: MyAnimals = {
  donations: [{ reference: "r1", campaign_id: "milo-vaccines", campaign_name: vaccines, amount: 20, created_at: "2026-12-21T17:00:00Z" }],
  campaigns: [
    { id: "milo-vaccines", name: vaccines, animal: { name: "Milo" }, followed: true, newest_update: update },
    { id: "bella-leg-surgery", name: { en: "Surgery for Bella", ms: "Pembedahan Bella" }, animal: { name: "Bella" }, followed: false, newest_update: null },
  ],
};

const texts = (t: typeof en, locale: "en" | "ms") => ({
  locale,
  title: t.Nav.myAnimals,
  milo: vaccines[locale],
  following: t.Donor.following,
  update: update.text[locale],
  noUpdate: t.Donor.noUpdate,
  empty: t.Donor.empty,
  loadError: t.Donor.loadError,
  logIn: t.Donor.logIn,
});

/** The Malaysia date of 17:00 UTC is the next day. */
export const locales = [
  { ...texts(en, "en"), donation: "22 December 2026 (Malaysia time)RM 20 to Vaccines for MiloSimulated" },
  { ...texts(ms, "ms"), donation: "22 Disember 2026 (waktu Malaysia)RM 20 untuk Vaksin untuk MiloSimulasi" },
];
