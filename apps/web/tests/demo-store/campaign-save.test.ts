import { beforeEach, expect, test } from "vitest";

import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { bobby } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";

beforeEach(() => localStorage.clear());

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };

test("a save keeps the edited text in its place with the language of its first save, and a send makes one campaign", async () => {
  const saved = await saveDemoCampaign(bobby, undefined, "en");
  const other = await saveDemoCampaign(bobby, undefined, "en");
  await saveDemoCampaign(saved, { ...parts, title: " Edited " }, "ms");
  await saveDemoCampaign(saved, { ...parts, title: "Edited again" }, "en");
  expect(demoCampaigns()).toEqual([other, { ...saved, parts: { ...parts, title: "Edited again" }, locale: "ms" }]);
  const sent = await sendDemoCampaign(bobby, parts, "en");
  expect(demoCampaigns().map((item) => [item.id, item.status])).toEqual([[sent.id, "waiting"], [other.id, "draft"], [saved.id, "draft"]]);
  expect(sent).toMatchObject({ parts, locale: "en", factsLocale: "en" });
});
