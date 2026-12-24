import { scanStates } from "../../axeStates/run";
import { signUpShelter } from "../../axeStates/users";
import { test } from "../../consoleErrors";
import { addCampaigns, type Made } from "./campaigns";
import { historyStates } from "./histories";
import { ownStates } from "./own";
import { ownPageStates } from "./ownPages";
import { reviewStates } from "./review";
import { dropShelter, withSession } from "./shelters";

// B-138 T2: a new approved shelter with API campaigns and decisions changes the shared data, so it is in "donations".
let shelter: Awaited<ReturnType<typeof signUpShelter>> | undefined;
let made: Made | undefined;
const get = () => {
  if (!made) throw new Error("The setup made no shelter");
  return made;
};
test.describe.configure({ mode: "serial" });
test.beforeAll(() =>
  withSession(async (session) => {
    // The id is kept at once, so the cleanup also removes the shelter when a later setup step fails.
    shelter = await signUpShelter(session);
    made = { ...shelter, ...(await addCampaigns(session, shelter.id)) };
  }),
);
test.afterAll(() => {
  if (shelter) dropShelter(shelter.id);
});

scanStates([...ownStates(get), ...ownPageStates(get), ...reviewStates(get), ...historyStates(get)]);
