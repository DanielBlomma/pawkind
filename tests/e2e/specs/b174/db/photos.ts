import { expect, type APIRequestContext } from "@playwright/test";

import fixtures from "../../../../../services/api/app/seed/demo_fixtures.json" with { type: "json" };
import { api } from "../../b75/shelter";

export const shelter = "selangor-stray-care";
/** The seed photo of the shelter: a file of the web app. */
export const seedPhoto = fixtures.shelters.find((item) => item.slug === shelter)?.photo;
type Page = { photo: string | null; team: { photo: string | null }[] };

/** The URLs of the stored photos (not files of the web app) on the public page and on the member page. */
export async function storedPhotos(request: APIRequestContext, headers: object) {
  const pages: Page[] = [];
  for (const path of [`/shelter-pages/${shelter}`, `/shelters/${shelter}/page`]) {
    const answer = await request.get(`${api}${path}`, { headers: { ...headers } });
    expect(answer.status(), path).toBe(200);
    pages.push(await answer.json());
  }
  const all = pages.flatMap((page) => [page.photo, ...page.team.map((person) => person.photo)]);
  return all.filter((photo): photo is string => photo !== null && !photo.startsWith("/photos/"));
}

/** The status of each photo URL of the API. */
export async function statuses(request: APIRequestContext, headers: object, urls: string[]) {
  const answers = await Promise.all(urls.map((url) => request.get(`${api}${url}`, { headers: { ...headers } })));
  return answers.map((answer) => answer.status());
}
