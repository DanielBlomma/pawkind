import { expect, type APIRequestContext } from "@playwright/test";

import { call, own } from "./api";

/** Starts the AI draft and waits for the worker (no key in e2e: a template draft). */
export async function draftDone(request: APIRequestContext, headers: object, slug: string) {
  expect((await call(request, `${own(slug)}/draft`, headers, {})).status).toBe(200);
  await expect.poll(async () => (await call(request, `${own(slug)}/provenance`, headers)).json[0]?.status).toBe("succeeded");
}
