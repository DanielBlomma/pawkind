import { scanStates } from "../../axeStates/run";
import { test } from "../../consoleErrors";
import { shelterWithCampaigns, type Made } from "./campaigns";
import { historyStates } from "./histories";
import { ownStates } from "./own";
import { ownPageStates } from "./ownPages";
import { reviewStates } from "./review";
import { dropShelter } from "./shelters";

// B-138 T2: a new approved shelter with API campaigns and decisions changes the shared data, so it is in "donations".
let made: Made | undefined;
const get = () => {
  if (!made) throw new Error("The setup made no shelter");
  return made;
};
test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  made = await shelterWithCampaigns();
});
test.afterAll(() => {
  if (made) dropShelter(made.id);
});

scanStates([...ownStates(get), ...ownPageStates(get), ...reviewStates(get), ...historyStates(get)]);
