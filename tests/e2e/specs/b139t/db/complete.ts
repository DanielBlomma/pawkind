import { expect, request } from "@playwright/test";

import type { Account } from "../../b19/accounts";
import { sql } from "../../b28/db";
import { api } from "../../b26/db/campaigns";
import { sessionOf } from "../../b26/db/tester/records";

/**
 * The review queue approves only a complete campaign: a text in en and ms, a type of help, a place and an animal
 * picture. A campaign of a member does not have them yet (POST .../approve gives 409 "The campaign is not complete").
 * B-66 (translation) and #3244 add them in the app; until then the test adds them in the database. The en text is a
 * copy of the ms text, and the facts of the Share kit (the revision) do not change.
 */
export function complete(slug: string) {
  const both = (column: string) => `${column} = ${column} || jsonb_build_object('en', ${column}->>'ms')`;
  const verification = `'{"en": "Vet invoice (test)", "ms": "Invois doktor haiwan (ujian)"}'`;
  const set = `${both("name")}, ${both("purpose")}, ${both("story")}, cause = 'medical', verification = ${verification}`;
  sql(`UPDATE campaigns SET ${set} WHERE slug = :slug`, { slug });
  const shelter = "(SELECT shelter_id FROM campaigns WHERE slug = :slug)";
  sql(`UPDATE shelters SET location = 'selangor' WHERE id = ${shelter}`, { slug });
  sql(`INSERT INTO media_assets (id, animal_id, shelter_id, uri, content_type)
    SELECT gen_random_uuid(), animal_id, shelter_id, '/demo/cat.svg', 'image/svg+xml' FROM campaigns WHERE slug = :slug`, { slug });
}

/** The moderator of the test approves the campaign in review with the API of the review queue: it is published. */
export async function moderatorApproves(slug: string, moderator: Account) {
  const own = await request.newContext();
  const answer = await own.post(`${api}/moderation/campaigns/${slug}/approve`, { headers: await sessionOf(moderator) });
  expect(answer.status()).toBe(204);
  await own.dispose();
}
