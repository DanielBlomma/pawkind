import { expect, type APIRequestContext } from "@playwright/test";

import { call, moderation, own } from "./api";
import { draftDone } from "./draftDone";
import type { privateData } from "./private";
import { plant } from "./records";

/**
 * The stored private data of a draft campaign (criterion 4): the planted job data, an edited story, then the
 * approval of the member and a rejection with a private reason by the moderator.
 */
export async function storePrivate(request: APIRequestContext, member: object, moderator: object, slug: string, d: ReturnType<typeof privateData>) {
  await draftDone(request, member, slug);
  plant(slug, d.secret, d.note, "gpt-e2e-model");
  const parts = { title: "Eye check for Comot", story: d.story, need: "An eye check." };
  expect((await call(request, `${own(slug)}/revisions`, member, { parts })).status).toBe(201);
  expect((await call(request, `${own(slug)}/publish`, member, { revision: 2 })).status).toBe(200);
  expect((await call(request, `${moderation(slug)}/reject`, moderator, { reason: d.reason })).status).toBe(204);
}

/** The types of the history of storePrivate, oldest first. The edit of the story is not an approval. */
export const storedTypes = ["ai_draft", "revision_approval", "moderator_decision"];

/** The answers of the API for the member (shelter path) and for the moderator (moderation path). */
export const bothAnswers = async (request: APIRequestContext, slug: string, member: object, moderator: object) => [
  await call(request, `${own(slug)}/provenance`, member),
  await call(request, `${moderation(slug)}/provenance`, moderator),
];
