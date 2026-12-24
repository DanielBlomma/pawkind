import { expect } from "@playwright/test";

import { photo } from "../b12t";
import { approvedShelter, saveInApi } from "../b22/steps";
import { cookieOf, shelterOf } from "../b22t/api";
import { stored } from "../b22t/db";
import { sql } from "../b28/db";
import { test } from "../consoleErrors";
import { refusesEachWrite } from "./access";

/** B-66: a member of another shelter cannot change the place, the text, the photo or the status of the campaign. */
test("a member of another shelter cannot change the campaign", async ({ page, context, browser }) => {
  await approvedShelter(page);
  const id = await saveInApi(page);
  const owner = await shelterOf(await cookieOf(context));
  const before = stored(id);
  const other = await (await browser.newContext()).newPage();
  await approvedShelter(other);
  const cookie = await cookieOf(other.context());
  await refusesEachWrite(cookie, owner, id, (await photo(page)).buffer, [403, 404]);
  expect(stored(id)).toEqual(before);
  expect(sql("SELECT location FROM shelters WHERE slug = :slug", { slug: owner })).toEqual([[null]]);
  expect(sql("SELECT count(*) FROM media_assets m JOIN campaigns c ON c.id = m.campaign_id WHERE c.slug = :slug", { slug: id })).toEqual([[1]]);
});
