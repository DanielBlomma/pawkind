import type { CardCampaign, PublicAnimal, PublicView } from "./publicCampaign";
import type { Animal, Shelter } from "./demoTypes";

/** The id is the UUID of the API, also for a demo animal (lib/campaignStep.ts). */
type ApiAnimal = PublicAnimal & Pick<Animal, "id">;

/** A campaign as the API gives it: the animal and the shelter are in the campaign. */
export type ApiCampaign<C extends CardCampaign> = C & { animal: ApiAnimal; shelter: Shelter };

/** The view of a campaign of the API: the public view with the id of its animal. */
type ApiView<C extends CardCampaign> = PublicView<C> & { animal: ApiAnimal };

/** A photo of a campaign in the API (B-23) is at /campaigns/{id}/photos/{photo_id}; the web forwards it at /api. */
export const webImage = (image: string) => (image.startsWith("/campaigns/") ? `/api${image}` : image);

export function toView<C extends CardCampaign>({ animal, shelter, ...campaign }: ApiCampaign<C>): ApiView<C> {
  // A bad answer without the animal stays as it is: the checks of the page decide about it.
  const shown = animal && { ...animal, image: webImage(animal.image) };
  return { campaign: campaign as unknown as C, animal: shown, shelter };
}

/** True for a photo that a shelter uploaded (B-23, B-66); false for a demo drawing of the seed. */
export const isShelterPhoto = (image: string) => image.startsWith("/api/campaigns/");
