import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { act, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { fixedNames, itemNames, messages, noRequests, openQueue, sentGroup } from "./helpers";
import { parts, sendBobby, sendMilo, updateName } from "./seeds";

noRequests(decide);

test("the sent items that wait for review show first, the oldest first, then the four fixed items", () => {
  sendBobby();
  sendBobby({ parts: { ...parts, title: "Help Rex" } });
  sendBobby({ status: "draft" });
  sendBobby({ status: "published", cause: "food" });
  sendMilo();
  sendMilo({ status: "rejected", reason: "No." });
  openQueue();
  expect(sentGroup()).toBeTruthy();
  expect(itemNames()).toEqual(["Help Bobby", "Help Rex", updateName, ...fixedNames]);
  expect(screen.getByText(messages.en.ModerationDemo.flaggedReason)).toBeTruthy();
});

test("without sent items, only the four fixed items show; an item that the shelter sends later shows at once", () => {
  openQueue();
  expect(sentGroup()).toBeNull();
  expect(itemNames()).toEqual(fixedNames);
  act(() => void sendBobby());
  expect(itemNames()).toEqual(["Help Bobby", ...fixedNames]);
});
