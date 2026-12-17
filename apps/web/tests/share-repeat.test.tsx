import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderReceipt, setNavigator, setUpReceipt, status } from "./shareHelpers";

setUpReceipt();

test.each([
  ["the copy works", { writeText: vi.fn().mockResolvedValue(undefined) }, "Link copied."],
  ["the browser has no clipboard API", undefined, `Copy the link by hand: ${window.location.origin}/en/campaigns/milo-vaccines`],
])("when %s, a second Copy link clears the status and shows the result again", async (_, clipboard, result) => {
  setNavigator("clipboard", clipboard);
  renderReceipt();
  const copy = screen.getByRole("button", { name: "Copy link" });
  await act(async () => fireEvent.click(copy));
  expect(status().textContent).toBe(result);
  const texts: string[] = [];
  const observer = new MutationObserver(() => texts.push(status().textContent ?? ""));
  observer.observe(status(), { childList: true, subtree: true, characterData: true });
  await act(async () => fireEvent.click(copy));
  observer.disconnect();
  expect(texts.slice(texts.indexOf(""))).toEqual(["", result]);
  expect(status().textContent).toBe(result);
});
