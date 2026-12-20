/** A new campaign is a cat or a dog (#2742). */
export const newCampaignSpecies = ["cat", "dog"] as const;
export type NewCampaignSpecies = (typeof newCampaignSpecies)[number];

/** A campaign from before B-77 can keep "other", so a stored campaign accepts it (the same as the API). */
export const storedSpecies = [...newCampaignSpecies, "other"] as const;
export type StoredSpecies = (typeof storedSpecies)[number];
