import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderReceipt, setNavigator, setUpReceipt, shareLinks } from "./shareHelpers";

setUpReceipt();

test("when the share sheet fails for another reason, the donor gets Copy link and the links", async () => {
  setNavigator("share", vi.fn().mockRejectedValue(new DOMException("No permission", "NotAllowedError")));
  renderReceipt();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Share" })));
  expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  expect(screen.getByRole("button", { name: "Copy link" })).toBeDefined();
  expect(shareLinks()).toHaveLength(3);
});

test("when canShare does not accept the data, the donor gets Copy link and the links", () => {
  setNavigator("share", vi.fn());
  setNavigator("canShare", () => false);
  renderReceipt();
  expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  expect(screen.getByRole("button", { name: "Copy link" })).toBeDefined();
  expect(shareLinks()).toHaveLength(3);
});

test("after a share error, the same button becomes Copy link and keeps the focus", async () => {
  setNavigator("share", vi.fn().mockRejectedValue(new DOMException("No permission", "NotAllowedError")));
  renderReceipt();
  const button = screen.getByRole("button", { name: "Share" });
  button.focus();
  await act(async () => fireEvent.click(button));
  expect(screen.getByRole("button", { name: "Copy link" })).toBe(button);
  expect(document.activeElement).toBe(button);
});
