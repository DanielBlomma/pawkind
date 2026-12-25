import { expect, type APIRequestContext } from "@playwright/test";

import { seedPhoto } from "../../b174/db/photos";
import { call } from "../../b32t/api";
import { api, apiPage, type PageData } from "../../b75/shelter";

export const shelter = "selangor-stray-care";

/** The status of a GET of each path in the API (with the member cookie). */
export async function statuses(request: APIRequestContext, headers: object, paths: string[]) {
  const answers = await Promise.all(paths.map((path) => request.get(`${api}${path}`, { headers: { ...headers } })));
  return answers.map((answer) => answer.status());
}

/** The public page and the member page of the shelter in the API. */
export async function bothPages(request: APIRequestContext, headers: object): Promise<PageData[]> {
  const member = await call(request, `/shelters/${shelter}/page`, headers);
  expect(member.status).toBe(200);
  return [await apiPage(request, shelter), member.json];
}

const teamIds = (pages: PageData[]) => pages.map((page) => page.team.map((person) => person.id));

/** Each page has the same persons as before, the seed shelter photo, and no photo of a person (also not of person). */
export function expectSeedPhotosOnly(pages: PageData[], before: PageData[], person: string) {
  expect(teamIds(pages)).toEqual(teamIds(before));
  for (const data of pages) {
    expect(data.photo).toBe(seedPhoto);
    expect(data.team.find((p) => p.id === person)).toHaveProperty("photo", null);
    expect(data.team.map((p) => p.photo)).toEqual(data.team.map(() => null));
  }
}
