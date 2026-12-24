import { expect } from "@playwright/test";

import { scanStates } from "../../axeStates/run";
import { test } from "../../consoleErrors";
import { dropShelter, moderatorSession, newShelter, post } from "./shelters";
import { memberOf } from "./steps";
import { waitingStates } from "./waiting";

// B-138 T2: a new shelter goes to the review queue of the moderator, so the test is in the project "donations".
type Shelter = Awaited<ReturnType<typeof waitingShelter>>;
const made: Shelter[] = [];
const shelter = (index: number) => () => {
  const one = made[index];
  if (!one) throw new Error("The setup made no shelter");
  return one;
};

/** A new shelter that waits for review, without its setup session. */
async function waitingShelter() {
  const { session, ...one } = await newShelter();
  await session.dispose();
  return one;
}

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  made.push(await waitingShelter(), await waitingShelter());
  const moderator = await moderatorSession();
  await post(moderator, `/moderation/shelters/${made[1].id}/reject`, { reason: "No address." });
  await moderator.dispose();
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
