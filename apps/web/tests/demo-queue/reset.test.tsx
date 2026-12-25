import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { act, fireEvent, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { demoCampaigns } from "../helpers/demoStore";
import { item, push, t, write } from "../moderation/helpers";
import { fixedNames, itemNames, messages, noRequests, openQueue } from "./helpers";
import { sendBobby } from "./seeds";

noRequests(decide);

test("Reset demo removes the sent items and brings back the fixed items, without the old result and reason", async () => {
  sendBobby();
  openQueue();
  const [shelter, review] = fixedNames;
  await push(shelter, t.approve);
  const result = () => document.querySelector(".moderation-result")?.textContent;
  expect(result()).toBe(t.done.shelter.approve.replace("<n>{name}</n>", shelter));
  write(review, "An old reason");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: messages.en.Shelter.reset })));
  expect(await screen.findByText(messages.en.Shelter.resetDone)).toBeTruthy();
  expect(itemNames()).toEqual(fixedNames);
  expect(demoCampaigns()).toEqual([]);
  expect(result()).toBe("");
  expect((within(item(review)).getByLabelText(t.reasonLabel) as HTMLTextAreaElement).value).toBe("");
});
