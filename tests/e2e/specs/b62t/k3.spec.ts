import { expect, test } from "@playwright/test";

import { review } from "./review";
import { call, signUp } from "./api";

const waiting = [403, JSON.stringify({ detail: "Waiting for review" })];

/** B-62 K3, in the running API: a shelter that waits for review cannot publish, until the approve command. */
test("a new shelter cannot publish; after the documented approve command it can", async ({ request }) => {
  const shelter = await signUp(request);
  const publish = () => call(request, "POST", `/shelters/${shelter.id}/publish`, shelter.headers);
  expect(await publish()).toEqual(waiting);
  expect(await publish()).toEqual(waiting);
  expect(review("waiting")).toContain(`${shelter.id}  `);

  expect(review("approve", "--shelter", shelter.id)).toBe(`The shelter ${shelter.id} is approved.\n`);
  expect(await publish()).toEqual([204, null]);
  const [, me] = await call(request, "GET", "/auth/me", shelter.headers);
  expect(JSON.parse(String(me)).shelter_status).toBe("approved");
  expect(review("waiting")).not.toContain(`${shelter.id}  `);
});
