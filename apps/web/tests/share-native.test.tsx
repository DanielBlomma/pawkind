import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { cases, expectNoPrivateData } from "./shareCases";
import { campaignUrl, renderReceipt, setNavigator, setUpReceipt, shareLinks } from "./shareHelpers";

setUpReceipt();

test.each(cases)("in $locale, with the Web Share API, Share opens the share sheet with the text and the campaign link", async (c) => {
  const share = vi.fn().mockResolvedValue(undefined);
  setNavigator("share", share);
  setNavigator("canShare", () => true);
  renderReceipt(c.locale);
  expect(screen.queryByRole("button", { name: c.copy })).toBeNull();
  expect(shareLinks()).toEqual([]);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: c.share })));
  expect(share).toHaveBeenCalledWith({ text: c.text, url: campaignUrl(c.locale) });
  expectNoPrivateData(JSON.stringify(share.mock.calls));
});

test("when the donor closes the share sheet, the app shows no error and keeps Share", async () => {
  setNavigator("share", vi.fn().mockRejectedValue(new DOMException("Share canceled", "AbortError")));
  renderReceipt();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Share" })));
  expect(screen.getByRole("button", { name: "Share" })).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(document.querySelector(".donate-share")!.textContent).toBe("Ask your friends to support Vaccines for Milo.Share");
});
