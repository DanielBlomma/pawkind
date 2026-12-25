import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { fireEvent, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { demoCampaigns } from "../helpers/demoStore";
import { item, push, t, write } from "../moderation/helpers";
import { fixedNames, itemNames, noRequests, openQueue } from "./helpers";
import { sendBobby } from "./seeds";

noRequests(decide);

const bobby = () => within(item("Help Bobby"));

test("Approve of a sent campaign asks for the type of help, then publishes it in the demo store", async () => {
  const sent = sendBobby();
  openQueue();
  await push("Help Bobby", t.approve);
  expect(bobby().getByRole("alert").textContent).toBe(t.errors.cause);
  expect(demoCampaigns()).toEqual([sent]);
  fireEvent.change(bobby().getByLabelText(t.cause), { target: { value: "medical" } });
  await push("Help Bobby", t.approve);
  expect(demoCampaigns()).toEqual([{ ...sent, status: "published", cause: "medical" }]);
  expect(screen.getByRole("status").textContent).toBe(t.done.campaign.approve.replace("<n>{name}</n>", "Help Bobby"));
  expect(document.activeElement?.textContent).toBe(screen.getByRole("status").textContent);
  expect(itemNames()).toEqual(fixedNames);
});

test("Reject of a sent campaign needs a reason, then the demo store keeps the reason and its language", async () => {
  const sent = sendBobby();
  openQueue();
  write("Help Bobby", "  ");
  await push("Help Bobby", t.reject);
  expect(bobby().getByRole("alert").textContent).toContain(t.reasonEmpty);
  expect(demoCampaigns()).toEqual([sent]);
  write("Help Bobby", " The photo is not clear. ");
  await push("Help Bobby", t.reject);
  expect(demoCampaigns()).toEqual([{ ...sent, status: "rejected", reason: "The photo is not clear.", reasonLocale: "en" }]);
  expect(screen.getByRole("status").textContent).toBe(t.done.campaign.reject.replace("<n>{name}</n>", "Help Bobby"));
});
