import type { Locale } from "../i18n/routing";

/**
 * Demo fixture data for the prototype (memory #2116). Later the API replaces it.
 * All shelters, animals and stories are invented demo data. The UI marks each story and each image with "Demo".
 * There is no photo score: the sequence of the campaigns is the sequence of this list.
 */

export const speciesValues = ["cat", "dog", "rabbit"] as const;
export const locationValues = ["kuala-lumpur", "selangor", "penang", "johor"] as const;
export const causeValues = ["medical", "food", "sterilisation", "rescue"] as const;

export type Species = (typeof speciesValues)[number];
export type Location = (typeof locationValues)[number];
export type Cause = (typeof causeValues)[number];

/** A text of the story in each demo language. UI labels are in the message files, not here. */
export type LocalText = Record<Locale, string>;

export interface Shelter {
  id: string;
  name: string;
  location: Location;
}

export interface Animal {
  id: string;
  name: string;
  species: Species;
  shelterId: string;
  /** A mock drawing, not a photo of the animal. */
  image: string;
}

export interface CampaignUpdate {
  date: string;
  text: LocalText;
}

export interface Campaign {
  /** A stable id. The campaign page and the donation flow use it in the URL. */
  id: string;
  animalId: string;
  shelterId: string;
  name: LocalText;
  /** The care purpose: what the money pays for. */
  purpose: LocalText;
  cause: Cause;
  /** The source that verified the need. */
  verification: LocalText;
  /** The story of the animal, as the shelter wrote it. */
  story: LocalText;
  /** The progress updates of the shelter, newest first. The date is YYYY-MM-DD. */
  updates: CampaignUpdate[];
  /** Amounts in MYR. */
  target: number;
  raised: number;
}

export const shelters: Shelter[] = [
  { id: "paws-haven-kl", name: "Paws Haven KL", location: "kuala-lumpur" },
  { id: "selangor-stray-care", name: "Selangor Stray Care", location: "selangor" },
  { id: "island-animal-rescue", name: "Island Animal Rescue", location: "penang" },
  { id: "johor-furry-friends", name: "Johor Furry Friends", location: "johor" },
];

const image = (species: Species) => `/demo/${species}.svg`;

export const animals: Animal[] = [
  { id: "milo", name: "Milo", species: "cat", shelterId: "paws-haven-kl", image: image("cat") },
  { id: "bella", name: "Bella", species: "dog", shelterId: "selangor-stray-care", image: image("dog") },
  { id: "coco", name: "Coco", species: "rabbit", shelterId: "island-animal-rescue", image: image("rabbit") },
  { id: "lucky", name: "Lucky", species: "dog", shelterId: "johor-furry-friends", image: image("dog") },
  { id: "oyen", name: "Oyen", species: "cat", shelterId: "selangor-stray-care", image: image("cat") },
  { id: "putih", name: "Putih", species: "rabbit", shelterId: "paws-haven-kl", image: image("rabbit") },
  { id: "rimau", name: "Rimau", species: "cat", shelterId: "island-animal-rescue", image: image("cat") },
  { id: "max", name: "Max", species: "dog", shelterId: "paws-haven-kl", image: image("dog") },
  // Animals of campaigns that are not public yet. Only the shelter dashboard shows them.
  { id: "tompok", name: "Tompok", species: "cat", shelterId: "paws-haven-kl", image: image("cat") },
  { id: "gebu", name: "Gebu", species: "rabbit", shelterId: "paws-haven-kl", image: image("rabbit") },
];

const vetEstimate: LocalText = {
  en: "A written cost estimate from the shelter's vet clinic (demo)",
  ms: "Anggaran kos bertulis daripada klinik veterinar pusat perlindungan (demo)",
};
const shelterRecords: LocalText = {
  en: "The shelter's feeding and care records (demo)",
  ms: "Rekod pemakanan dan penjagaan pusat perlindungan (demo)",
};

export const campaigns: Campaign[] = [
  {
    id: "milo-vaccines",
    animalId: "milo",
    shelterId: "paws-haven-kl",
    name: { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" },
    purpose: {
      en: "Pays for Milo's first two vaccines and a health check.",
      ms: "Membayar dua vaksin pertama dan pemeriksaan kesihatan untuk Milo.",
    },
    cause: "medical",
    verification: vetEstimate,
    target: 500,
    raised: 120,
    story: {
      en: "Milo is a young cat. A volunteer found him alone near a market in Kuala Lumpur. He is friendly and he eats well.",
      ms: "Milo ialah seekor kucing muda. Seorang sukarelawan menemuinya bersendirian dekat sebuah pasar di Kuala Lumpur. Dia mesra dan makan dengan baik.",
    },
    updates: [
      { date: "2026-12-12", text: { en: "The vet did the health check. Milo is ready for his first vaccine.", ms: "Doktor veterinar membuat pemeriksaan kesihatan. Milo sedia untuk vaksin pertamanya." } },
      { date: "2026-12-05", text: { en: "Milo arrived at the shelter and is in a quiet room.", ms: "Milo tiba di pusat perlindungan dan berada di bilik yang tenang." } },
    ],
  },
  {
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
    raised: 1850,
    story: {
      en: "Bella is an adult dog. A car hit her near a road in Selangor. She walks on three legs and needs surgery.",
      ms: "Bella ialah seekor anjing dewasa. Sebuah kereta melanggarnya dekat jalan di Selangor. Dia berjalan dengan tiga kaki dan perlu dibedah.",
    },
    updates: [
      { date: "2026-12-10", text: { en: "The vet set the date for the surgery.", ms: "Doktor veterinar menetapkan tarikh pembedahan." } },
      { date: "2026-12-02", text: { en: "Bella gets medicine for the pain and rests in a cage.", ms: "Bella mendapat ubat untuk sakit dan berehat di dalam sangkar." } },
    ],
  },
  {
    id: "coco-food",
    animalId: "coco",
    shelterId: "island-animal-rescue",
    name: { en: "Fresh food for Coco", ms: "Makanan segar untuk Coco" },
    purpose: {
      en: "Pays for hay and fresh vegetables for Coco for three months.",
      ms: "Membayar rumput kering dan sayur segar untuk Coco selama tiga bulan.",
    },
    cause: "food",
    verification: shelterRecords,
    target: 400,
    raised: 400,
    story: {
      en: "Coco is a rabbit. Her old owner could not keep her. She needs fresh hay and vegetables each day.",
      ms: "Coco ialah seekor arnab. Pemilik lamanya tidak dapat menjaganya. Dia memerlukan rumput kering dan sayur segar setiap hari.",
    },
    updates: [
      { date: "2026-12-08", text: { en: "The target is complete. Thank you. The shelter bought the hay for three months.", ms: "Sasaran sudah dicapai. Terima kasih. Pusat perlindungan membeli rumput kering untuk tiga bulan." } },
    ],
  },
  {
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
    raised: 300,
    story: {
      en: "Lucky is a young dog. The shelter team found him at the side of a road in Johor.",
      ms: "Lucky ialah seekor anjing muda. Pasukan pusat perlindungan menemuinya di tepi jalan di Johor.",
    },
    updates: [
      { date: "2026-12-11", text: { en: "Lucky is now at the shelter and eats on his own.", ms: "Lucky kini di pusat perlindungan dan makan sendiri." } },
    ],
  },
  {
    id: "oyen-sterilisation",
    animalId: "oyen",
    shelterId: "selangor-stray-care",
    name: { en: "Sterilisation for Oyen", ms: "Pemandulan untuk Oyen" },
    purpose: {
      en: "Pays for Oyen's sterilisation and the medicine after the operation.",
      ms: "Membayar pemandulan Oyen dan ubat selepas pembedahan.",
    },
    cause: "sterilisation",
    verification: vetEstimate,
    target: 250,
    raised: 75,
    story: {
      en: "Oyen is an orange cat. He lives at the shelter and is ready for sterilisation.",
      ms: "Oyen ialah seekor kucing oren. Dia tinggal di pusat perlindungan dan sedia untuk dimandulkan.",
    },
    updates: [
      { date: "2026-12-09", text: { en: "The vet did the check before the operation.", ms: "Doktor veterinar membuat pemeriksaan sebelum pembedahan." } },
    ],
  },
  {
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
    raised: 0,
    story: {
      en: "Putih is a white rabbit. She came to the shelter with two other rabbits.",
      ms: "Putih ialah seekor arnab putih. Dia datang ke pusat perlindungan bersama dua ekor arnab lain.",
    },
    updates: [],
  },
  {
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
    raised: 990,
    story: {
      en: "Rimau is a striped cat. He has an infection in his left eye.",
      ms: "Rimau ialah seekor kucing berbelang. Dia mempunyai jangkitan pada mata kirinya.",
    },
    updates: [
      { date: "2026-12-13", text: { en: "Rimau started the eye drops. The eye is less red.", ms: "Rimau mula menggunakan ubat titis mata. Matanya kurang merah." } },
      { date: "2026-12-06", text: { en: "The vet found the infection and gave a cost estimate.", ms: "Doktor veterinar menemui jangkitan dan memberi anggaran kos." } },
    ],
  },
  {
    id: "max-sterilisation",
    animalId: "max",
    shelterId: "paws-haven-kl",
    name: { en: "Sterilisation for Max", ms: "Pemandulan untuk Max" },
    purpose: {
      en: "Pays for Max's sterilisation, so that he is ready for adoption.",
      ms: "Membayar pemandulan Max, supaya dia sedia untuk diambil sebagai haiwan peliharaan.",
    },
    cause: "sterilisation",
    verification: vetEstimate,
    target: 300,
    raised: 210,
    story: {
      en: "Max is a calm adult dog. After his sterilisation, he can go to a new home.",
      ms: "Max ialah seekor anjing dewasa yang tenang. Selepas dimandulkan, dia boleh pergi ke rumah baharu.",
    },
    updates: [
      { date: "2026-12-07", text: { en: "A family wants to meet Max after the operation.", ms: "Sebuah keluarga mahu berjumpa Max selepas pembedahan." } },
    ],
  },
];

/** A campaign with its animal and shelter, as the browse page shows it. */
export interface CampaignView {
  campaign: Campaign;
  animal: Animal;
  shelter: Shelter;
}

function byId<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Unknown fixture id: ${id}`);
  return item;
}

export const campaignViews: CampaignView[] = campaigns.map((campaign) => ({
  campaign,
  animal: byId(animals, campaign.animalId),
  shelter: byId(shelters, campaign.shelterId),
}));

/** The campaign with this id, or undefined for an unknown id. */
export function findCampaignView(id: string): CampaignView | undefined {
  return campaignViews.find((view) => view.campaign.id === id);
}

/** The search text and the filters of the browse page. An empty string means "all". */
export interface CampaignFilters {
  query: string;
  species: Species | "";
  location: Location | "";
  cause: Cause | "";
}

export const noFilters: CampaignFilters = { query: "", species: "", location: "", cause: "" };

/** Lower case and without accents, so "cafe" finds "Café". */
const normalize = (text: string, locale: Locale) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale);

/**
 * The campaigns that agree with the search and all filters, in the fixture sequence.
 * The search looks in the campaign name, the purpose, the animal name and the shelter name.
 */
export function filterCampaigns(views: CampaignView[], filters: CampaignFilters, locale: Locale): CampaignView[] {
  const query = normalize(filters.query.trim(), locale);
  return views.filter(({ campaign, animal, shelter }) => {
    if (filters.species && animal.species !== filters.species) return false;
    if (filters.location && shelter.location !== filters.location) return false;
    if (filters.cause && campaign.cause !== filters.cause) return false;
    if (!query) return true;
    const text = [campaign.name[locale], campaign.purpose[locale], animal.name, shelter.name].join(" ");
    return normalize(text, locale).includes(query);
  });
}
