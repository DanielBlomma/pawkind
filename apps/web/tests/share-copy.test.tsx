import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { cases } from "./shareCases";
import { campaignUrl, messages, renderReceipt, setNavigator, setUpReceipt, status } from "./shareHelpers";

setUpReceipt();

test.each(cases)("in $locale, Copy link copies the campaign link and the status says it", async (c) => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  setNavigator("clipboard", { writeText });
  renderReceipt(c.locale);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: c.copy })));
  expect(writeText).toHaveBeenCalledWith(campaignUrl(c.locale));
  expect(status().textContent).toBe(messages[c.locale].Donate.linkCopied);
});

test.each([
  ["the browser rejects the copy", { writeText: vi.fn().mockRejectedValue(new DOMException("Denied", "NotAllowedError")) }],
  ["the browser has no clipboard API", undefined],
])("when %s, the status shows the link so the donor can copy it by hand", async (_, clipboard) => {
  setNavigator("clipboard", clipboard);
  renderReceipt();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy link" })));
  expect(status().textContent).toBe(`Copy the link by hand: ${campaignUrl("en")}`);
});
