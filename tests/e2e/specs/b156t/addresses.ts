import { otherShelter } from "./users";
import { apiURL, baseURL } from "./web";

/** Each address of the evidence file, with the status that each user gets. path: of the campaign in its own shelter. */
export function addresses(path: string, id: string) {
  const moderation = `/moderation/campaigns/${id}/evidence`;
  const forModerator = { visitor: 401, donor: 403, other: 403, member: 403, moderator: 200 };
  const forMember = { visitor: 401, donor: 403, other: 403, member: 200, moderator: 403 };
  return {
    [`${apiURL}${moderation}`]: forModerator,
    [`${baseURL}/api${moderation}`]: forModerator,
    [`${apiURL}${path}`]: forMember,
    [`${apiURL}/shelters/${otherShelter}/campaigns/${id}/evidence`]: { visitor: 401, donor: 403, other: 404, member: 403, moderator: 403 },
    // The web app has only the upload at this address, so it gives the file to nobody.
    [`${baseURL}/api${path}`]: { visitor: 405, donor: 405, other: 405, member: 405, moderator: 405 },
  };
}
