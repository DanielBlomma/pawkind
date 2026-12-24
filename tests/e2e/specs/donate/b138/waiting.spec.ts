import { expect } from "@playwright/test";

import { scanStates } from "../../axeStates/run";
import { signUpShelter } from "../../axeStates/users";
import { test } from "../../consoleErrors";
import { asModerator, dropShelter, post, withSession } from "./shelters";
import { memberOf } from "./steps";
import { waitingStates } from "./waiting";

// B-138 T2: a new shelter goes to the review queue of the moderator, so the test is in the project "donations".
const made: Awaited<ReturnType<typeof signUpShelter>>[] = [];
const shelter = (index: number) => () => {
  const one = made[index];
  if (!one) throw new Error("The setup made no shelter");
  return one;
};
test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  // Each id is kept at once, so the cleanup also removes it when a later setup step fails.
  for (let index = 0; index < 2; index++) await withSession(async (session) => made.push(await signUpShelter(session)));
  const reason = { reason: "No address." };
  await asModerator((moderator) => post(moderator, `/moderation/shelters/${shelter(1)().id}/reject`, reason));
});
test.afterAll(() => made.forEach((one) => dropShelter(one.id)));

scanStates([
  ...waitingStates(shelter(0)),
  {
    name: "the dashboard of a rejected shelter",
    path: "/shelters",
    user: memberOf(shelter(1)),
    act: (page, t) => expect(page.getByText(t.Shelter.rejectedText)).toBeVisible(),
  },
]);
