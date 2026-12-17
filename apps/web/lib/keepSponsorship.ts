import { choiceQuery, readStoredSponsorships, saveSponsorship, sponsorshipReference, type SponsorshipChoice } from "./sponsorship";

/**
 * Keeps the sponsorship of one confirmation, and returns its reference, or null when the browser does not allow the storage.
 * The review URL gets the reference before the sponsorship is kept. Thus a reload of the review page or a second try
 * uses the same reference, and saveSponsorship keeps no second sponsorship.
 */
export function keepSponsorship(choice: SponsorshipChoice): string | null {
  const fromUrl = new URLSearchParams(window.location.search).get("ref");
  const reference = sponsorshipReference(readStoredSponsorships(), fromUrl, choice);
  // Next.js supports window.history.replaceState. A reload of the review page then keeps the reference.
  window.history.replaceState(null, "", `${choiceQuery(choice)}&ref=${reference}`);
  try {
    saveSponsorship(reference, choice);
    return reference;
  } catch {
    return null;
  }
}
