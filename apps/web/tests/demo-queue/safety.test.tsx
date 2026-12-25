import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { demoCampaigns, demoUpdates } from "../helpers/demoStore";
import { item, push, t } from "../moderation/helpers";
import { fixedNames, itemNames, noRequests, openQueue } from "./helpers";
import { sendBobby, sendMilo, updateName } from "./seeds";

noRequests(decide);
afterEach(() => vi.unstubAllGlobals());

test("when the browser does not keep the decision, the item stays with an error, and the next try works", async () => {
  const sent = sendMilo();
  openQueue();
  const { locks } = navigator;
  vi.stubGlobal("navigator", { ...navigator, locks: undefined });
  await push(updateName, t.approve);
  expect(within(item(updateName)).getByRole("alert").textContent).toBe(t.errors.demoStorage);
  expect(demoUpdates()).toEqual([sent]);
  vi.stubGlobal("navigator", { ...navigator, locks });
  await push(updateName, t.approve);
  expect(demoUpdates()[0].status).toBe("published");
});

test("a decision on the fixed items does not change the demo store", async () => {
  const sent = sendBobby();
  openQueue();
  for (const name of fixedNames) await push(name, t.approve);
  expect(itemNames()).toEqual(["Help Bobby"]);
  expect(demoCampaigns()).toEqual([sent]);
});
