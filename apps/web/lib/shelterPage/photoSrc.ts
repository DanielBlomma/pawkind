/**
 * The src of a photo for the browser. The browser cannot reach the API, so a path of the API goes through the
 * forward routes under /api (app/api/shelters and app/api/shelter-pages). A web file or a data URL stays.
 */
export function photoSrc(photo: string) {
  return photo.startsWith("/shelter-pages/") || photo.startsWith("/shelters/") ? `/api${photo}` : photo;
}
