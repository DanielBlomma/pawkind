import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { demoUpdates } from "../helpers/demoStore";
import { item, push, t, write } from "../moderation/helpers";
import { fixedNames, itemNames, noRequests, openQueue, sentGroup } from "./helpers";
import { sendMilo, updateName } from "./seeds";

noRequests(decide);

test("Approve and Reject of sent updates change only that update, and then the group of sent items is empty", async () => {
  const [rejected, approved] = [sendMilo(), sendMilo({ campaignId: "putih-food" })];
  openQueue();
  const [, second] = itemNames() as string[];
  expect(within(item(updateName)).queryByLabelText(t.cause)).toBeNull();
  await push(second, t.approve);
  expect(demoUpdates()).toEqual([{ ...approved, status: "published" }, rejected]);
  expect(screen.getByRole("status").textContent).toBe(t.done.update.approve.replace("<n>{name}</n>", second));
  write(updateName, "Too short.");
  await push(updateName, t.reject);
  expect(demoUpdates()[1]).toEqual({ ...rejected, status: "rejected", reason: "Too short.", reasonLocale: "en" });
  expect(sentGroup()).toBeNull();
  expect(itemNames()).toEqual(fixedNames);
});
