// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { fetchStepView } from "../../lib/campaignStep";
import { findCampaignView } from "../../lib/campaigns";
import { stubFetch } from "../campaign-api/fetchStub";
import { member } from "./member";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

test("a member campaign comes from the API, with the animal id of the API", async () => {
  stubFetch(200, member);
  const view = await fetchStepView(member.id);
  expect(view?.campaign.name.en).toBe("Help Kiki see");
  expect(view?.shelter.name).toBe("Happy Tails");
  expect(view?.animal).toMatchObject({ id: member.animal.id, name: "Kiki" });
});

test("a demo campaign comes from the API, and its animal keeps the short id of the browser", async () => {
  const name = { en: "New name", ms: "Nama baharu" };
  stubFetch(200, { ...member, id: "milo-vaccines", name, animal: { ...member.animal, name: "Milo" } });
  const view = await fetchStepView("milo-vaccines");
  expect(view?.campaign.name).toEqual(name);
  expect(view?.animal).toMatchObject({ id: "milo", name: "Milo" });
});

test("when the API does not answer, a demo campaign keeps its steps and a member campaign gives null", async () => {
  stubFetch(503);
  expect(await fetchStepView("milo-vaccines")).toEqual(findCampaignView("milo-vaccines"));
  expect(await fetchStepView(member.id)).toBeNull();
});

test("a 404 of the API gives null, also for a demo campaign", async () => {
  stubFetch(404);
  expect(await fetchStepView("milo-vaccines")).toBeNull();
});
