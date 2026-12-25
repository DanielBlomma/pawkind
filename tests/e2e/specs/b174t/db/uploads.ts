import { expect, type APIRequestContext } from "@playwright/test";

import { call, newDraft, own } from "../../b32t/api";
import { apiPage } from "../../b75/shelter";
import { upload } from "../../b174/db/upload";
import { shelter, statuses } from "./apiPhotos";

/**
 * As a member: a JPEG for the shelter, a JPEG for the first person, and a draft campaign with a photo.
 * Gives the API paths of the three stored photos. Each gives 200 in the API, and the two page photos also on the web.
 */
export async function uploadThree(request: APIRequestContext, headers: object, baseURL: string) {
  const person = (await apiPage(request, shelter)).team[0].id;
  await upload(request, headers, `/shelters/${shelter}/page/photo`);
  await upload(request, headers, `/shelters/${shelter}/page/team/${person}/photo`);
  const draft = own(await newDraft(request, headers, "Needs an eye check.", "letter.pdf"));
  const page = await apiPage(request, shelter);
  const photos = (await call(request, `${draft}/photos`, headers)).json;
  expect(photos).toHaveLength(1);
  const team = page.team.find((p) => p.id === person)?.photo;
  const paths = [page.photo, team, `${draft}/photos/${photos[0].id}`] as string[];
  expect(paths[0]).toMatch(/^\/shelter-pages\//);
  expect(team).toMatch(/^\/shelter-pages\//);
  expect(await statuses(request, headers, paths)).toEqual([200, 200, 200]);
  for (const path of paths.slice(0, 2)) expect((await request.get(`${baseURL}/api${path}`)).status()).toBe(200);
  return { paths, draft, person };
}
