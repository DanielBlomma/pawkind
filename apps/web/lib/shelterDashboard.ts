import { animals, campaignViews, shelters, type Animal, type LocalText, type Shelter } from "./campaigns";

/**
 * Demo data of the shelter dashboard (screen 5). The demo has no login: "For shelters" opens the dashboard of one
 * demo shelter (decision #2302). Draft and in-review campaigns are not public, so Discover never shows them.
 */

/** The statuses in the sequence of the workflow. */
export const campaignStatuses = ["draft", "inReview", "published"] as const;
export type CampaignStatus = (typeof campaignStatuses)[number];

export interface DashboardCampaign {
  id: string;
  name: LocalText;
  animal: Animal;
  status: CampaignStatus;
}

export const demoShelterId = "paws-haven-kl";

function find<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Unknown fixture id: ${id}`);
  return item;
}

export const demoShelter: Shelter = find(shelters, demoShelterId);

/** Campaigns that are not public yet. They have no campaign page. */
const unpublished: DashboardCampaign[] = [
  {
    id: "tompok-skin-treatment",
    name: { en: "Skin treatment for Tompok", ms: "Rawatan kulit untuk Tompok" },
    animal: find(animals, "tompok"),
    status: "draft",
  },
  {
    id: "gebu-dental-care",
    name: { en: "Dental care for Gebu", ms: "Rawatan gigi untuk Gebu" },
    animal: find(animals, "gebu"),
    status: "inReview",
  },
];

/** The campaigns of the demo shelter: first the unpublished ones, then the public campaigns of the shelter. */
export const dashboardCampaigns: DashboardCampaign[] = [
  ...unpublished,
  ...campaignViews
    .filter((view) => view.shelter.id === demoShelterId)
    .map((view) => ({ id: view.campaign.id, name: view.campaign.name, animal: view.animal, status: "published" as const })),
];
