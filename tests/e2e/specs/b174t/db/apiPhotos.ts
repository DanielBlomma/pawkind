import { expect, type APIRequestContext } from "@playwright/test";

import { call } from "../../b32t/api";
import { api, apiPage } from "../../b75/shelter";

export const shelter = "selangor-stray-care";

/** The status of a GET of each path in the API (with the member cookie). */
export async function statuses(request: APIRequestContext, headers: object, paths: string[]) {
  const answers = await Promise.all(paths.map((path) => request.get(`${api}${path}`, { headers: { ...headers } })));
  return answers.map((answer) => answer.status());
}

/** The shelter photo and the photo of each person on the public page and on the member page of the API. */
export async function pagePhotos(request: APIRequestContext, headers: object) {
  const member = await call(request, `/shelters/${shelter}/page`, headers);
  expect(member.status).toBe(200);
  const pages = [await apiPage(request, shelter), member.json];
  return pages.flatMap((page) => [page.photo, ...page.team.map((person: { photo: string | null }) => person.photo)]);
}
